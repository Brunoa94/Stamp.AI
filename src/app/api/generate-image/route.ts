import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/service";
import { captureError } from "@/lib/observability/errorCapture";
import { OpenAIImageService } from "@/shared/services/openaiImageService";
import { withTimeout } from "@/lib/promiseUtils";
import { GENERATION_DEADLINE_MS } from "@/shared/constants/imageGeneration";
import { isRegisteredUser } from "@/shared/helpers/authIdentity";
import {
  detectImageMimeType,
  MAX_REFERENCE_IMAGE_BYTES,
} from "@/lib/images/imageUpload";

export const runtime = "nodejs";
// Uploading the reference photo and generating on Replicate can take over a minute.
// Must stay a literal (Next reads it statically) and above the client timeout.
export const maxDuration = 120;

class GenerationTimeoutError extends Error {
  constructor() {
    super("Image generation timed out");
    this.name = "GenerationTimeoutError";
  }
}

const GENERATION_MODES = ["initial", "refine"] as const;
type GenerationModeT = (typeof GENERATION_MODES)[number];

function isGenerationMode(value: string): value is GenerationModeT {
  return (GENERATION_MODES as readonly string[]).includes(value);
}

/** Marks the receipt as finished so the user can start the next generation. */
async function settleCoin(debitId: string): Promise<void> {
  try {
    const { error } = await createServiceClient().rpc("settle_generation_credit", {
      p_debit_id: debitId,
    });
    if (error) {
      throw new Error(error.message);
    }
  } catch (settleError) {
    // The user paid and has the design; the 120 s cutoff releases the block.
    captureError(settleError, {
      service: "ImageGeneration",
      action: "settleCoin",
    });
    console.error("[generate-image] generation credit settle failed", debitId);
  }
}

async function refundCoin(debitId: string): Promise<void> {
  try {
    const { error } = await createServiceClient().rpc("refund_generation_credit", {
      p_debit_id: debitId,
    });
    if (error) {
      throw new Error(error.message);
    }
  } catch (refundError) {
    // Never mask the original generation error; record the failed refund.
    captureError(refundError, {
      service: "ImageGeneration",
      action: "refundCoin",
    });
    console.error("[generate-image] generation credit refund failed", debitId);
  }
}

export async function POST(request: NextRequest) {
  try {
    // ── Authentication ──────────────────────────────────────────────────────────
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    // Generation is for registered users only; guests (anonymous sessions)
    // can upload their own image but not generate.
    if (!isRegisteredUser(user)) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 },
      );
    }

    const formData = await request.formData();
    const prompt = formData.get("prompt") as string;
    const image = formData.get("image") as File;
    const preservationStr = formData.get("preservation") as string;
    const preservation = preservationStr ? parseInt(preservationStr, 10) : 50;
    const removeBackgroundStr = formData.get("removeBackground") as string;
    const removeBackground = removeBackgroundStr !== "false";
    // Missing means "initial", so older clients keep working.
    const mode = (formData.get("mode") as string | null) ?? "initial";
    if (!isGenerationMode(mode)) {
      return NextResponse.json({ error: "Invalid mode" }, { status: 400 });
    }

    // Validate prompt: must exist, not be whitespace-only, and be within length limits
    const MAX_PROMPT_LENGTH = 500;
    if (!prompt || prompt.trim().length === 0) {
      return NextResponse.json(
        { error: "Prompt is required and cannot be empty" },
        { status: 400 },
      );
    }

    if (prompt.length > MAX_PROMPT_LENGTH) {
      return NextResponse.json(
        { error: `Prompt exceeds maximum length of ${MAX_PROMPT_LENGTH} characters` },
        { status: 400 },
      );
    }

    // ── Read image data (optional - prompt-only generation is supported) ────────
    let imageBuffer: ArrayBuffer | null = null;
    let mimeType: string | null = null;

    if (image && image.size > 0) {
      if (image.size > MAX_REFERENCE_IMAGE_BYTES) {
        return NextResponse.json(
          { error: "The image is too large. Please upload an image under 10 MB." },
          { status: 413 },
        );
      }

      imageBuffer = await image.arrayBuffer();
      if (imageBuffer.byteLength === 0) {
        return NextResponse.json(
          { error: "Failed to read image data" },
          { status: 400 },
        );
      }

      // The bytes decide the type; the declared MIME type is not trusted.
      mimeType = detectImageMimeType(new Uint8Array(imageBuffer, 0, Math.min(12, imageBuffer.byteLength)));
      if (!mimeType) {
        return NextResponse.json(
          { error: "Unsupported image format. Please upload a PNG, JPEG or WebP image." },
          { status: 415 },
        );
      }
    }

    // ── Generate image (gpt-image-2.5-flare on Replicate) ──────────────────────
    const hasReferenceImage = imageBuffer !== null && mimeType !== null;
    if (mode === "refine" && !hasReferenceImage) {
      return NextResponse.json(
        { error: "A design to refine is required" },
        { status: 400 },
      );
    }
    console.log("Generating image with Replicate");
    console.log("Preservation level:", preservation);
    console.log("Remove background:", removeBackground);
    console.log("Has reference image:", hasReferenceImage);
    console.log("Mode:", mode);
    if (hasReferenceImage && image) {
      console.log("Image file:", image.name, "MIME type:", mimeType);
    }

    // Service-only receipt: spend daily allowance first, then purchased credits.
    const { data: debitId, error: rpcError } = await createServiceClient().rpc(
      "spend_generation_credit", { p_user_id: user.id },
    );

    if (rpcError?.code === "PT409") {
      return NextResponse.json({ error: "GENERATION_IN_PROGRESS" }, { status: 409 });
    }
    if (rpcError?.code === "PT429") {
      return NextResponse.json({ error: "Too many generation requests" }, { status: 429 });
    }
    if (rpcError) {
      console.error("[generate-image] deduct_coin failed:", rpcError.message);
      return NextResponse.json(
        { error: "Failed to process coin deduction" },
        { status: 500 },
      );
    }

    if (!debitId) {
      return NextResponse.json(
        { error: "INSUFFICIENT_COINS" },
        { status: 402 },
      );
    }

    let result: Awaited<ReturnType<typeof OpenAIImageService.generateImage>>;
    try {
      const generation = mode === "refine"
        ? // Iterate on a design the user already generated
          OpenAIImageService.refineDesign(
            imageBuffer!,
            mimeType!,
            prompt,
            preservation,
            removeBackground,
          )
        : hasReferenceImage
        ? // Edit the uploaded photo into the design
          OpenAIImageService.generateImage(
            imageBuffer!,
            mimeType!,
            prompt,
            preservation,
            removeBackground,
          )
        : // Generate from prompt only (direct image generation)
          OpenAIImageService.generateFromPrompt(prompt, removeBackground);
      result = await withTimeout(generation, GENERATION_DEADLINE_MS, new GenerationTimeoutError());
    } catch (generationError) {
      // The user paid for nothing: give the coin back (service role only).
      await refundCoin(debitId);
      throw generationError;
    }

    await settleCoin(debitId);

    return NextResponse.json({
      success: true,
      imageUrl: result.imageUrl,
      enhancedPrompt: result.enhancedPrompt,
      originalPrompt: prompt,
    });
  } catch (error: unknown) {
    const err = error instanceof Error ? error : new Error(String(error));

    captureError(err, {
      service: "ImageGeneration",
      action: "generateImage",
    });

    console.error("[generate-image] Error:", err.message, err.stack);

    if (err instanceof GenerationTimeoutError) {
      return NextResponse.json(
        { error: "Image generation is taking too long. Your coin was refunded; please try again." },
        { status: 504 },
      );
    }
    if (err.message?.includes("moderation_blocked")) {
      return NextResponse.json(
        { error: "Your image or prompt was blocked by content moderation. Please try a different image or prompt." },
        { status: 422 },
      );
    }

    // Return user-friendly error messages; provider errors are never echoed.
    let userMessage =
      "We couldn't generate your image right now. Please try again in a moment.";

    if (err.message?.includes("API key")) {
      userMessage =
        "Image generation service is temporarily unavailable. Please try again later.";
    } else if (
      err.message?.includes("sharp") || err.message?.includes("libvips")
    ) {
      userMessage =
        "Image processing is temporarily unavailable. Please try again later.";
    } else if (err.message?.includes("background-removal")) {
      userMessage =
        "Image processing is temporarily unavailable. Please try again later.";
    } else if (err.message?.includes("REPLICATE_API_TOKEN")) {
      userMessage =
        "Image generation service is not configured. Please contact support.";
    }

    return NextResponse.json(
      {
        error: userMessage,
        // Only include technical details in development
        ...(process.env.NODE_ENV !== "production" && { details: err.message }),
      },
      { status: 500 },
    );
  }
}
