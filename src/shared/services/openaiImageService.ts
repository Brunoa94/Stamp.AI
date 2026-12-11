import { acceptanceImageMock } from "./acceptanceImageMock";
import { generateDesignOnReplicate } from "./replicateImageService";

interface OpenAIImageGenerationResult {
  imageUrl: string;
  enhancedPrompt: string;
}

/**
 * OpenAI Image Generation Service
 *
 * Generates designs with OpenAI's gpt-image-2.5-flare on Replicate. An
 * uploaded photo is edited directly (no separate description step), and the
 * model outputs the transparent background itself.
 */
export class OpenAIImageService {
  /**
   * How strictly to keep the parts of the photo the request doesn't mention,
   * by preservation level (0-100). A low level is the user asking for more
   * freedom; the requested edit itself is always applied.
   */
  private static getPreservationInstruction(preservation: number): string {
    if (preservation >= 80) {
      return "Keep everything the request doesn't mention exactly as it is: the same pose, composition, colors and details, and the subject's identity and appearance.";
    } else if (preservation >= 60) {
      return "Keep everything the request doesn't mention as it is; only light polish such as cleaner lines or richer colors is allowed.";
    } else if (preservation >= 40) {
      return "Keep the subject and composition recognizable; the style of the untouched parts may be adjusted so the whole design looks consistent.";
    } else if (preservation >= 20) {
      return "Keep the subject recognizable; the rest of the image may be restyled freely to suit the design.";
    } else {
      return "Keep only the subject's identity; the pose, style and composition may be freely reimagined.";
    }
  }

  /**
   * Get background instruction based on removeBackground flag
   */
  private static getBackgroundInstruction(removeBackground: boolean): string {
    if (removeBackground) {
      return "The subject must be completely isolated with NO background elements, NO shadows, NO floor reflections. Clean, crisp edges suitable for print production.";
    }
    return "Include background and environmental context from the original image.";
  }

  /**
   * Edit the uploaded photo into a design, with optional transparent background
   * @param imageBuffer - The input image as ArrayBuffer
   * @param mimeType - The MIME type of the input image
   * @param prompt - The user's prompt for image generation
   * @param preservation - Level of preservation (0-100). Higher = stay closer to original image.
   * @param removeBackground - Whether to generate with transparent background
   */
  static async generateImage(
    imageBuffer: ArrayBuffer,
    mimeType: string,
    prompt: string,
    preservation: number = 50,
    removeBackground: boolean = true,
  ): Promise<OpenAIImageGenerationResult> {
    const acceptanceResult = await acceptanceImageMock(prompt);
    if (acceptanceResult) return acceptanceResult;

    const preservationInstruction = this.getPreservationInstruction(preservation);
    const backgroundInstruction = this.getBackgroundInstruction(removeBackground);

    const enhancedPrompt = `Edit the provided image into a merchandise design according to this request: "${prompt}".

Preserve the original image and change only what the request asks for, unless the request explicitly asks for a broader change (for example a new style or a reimagined scene).

Preservation Level (${preservation}/100): ${preservationInstruction}

Requirements:
- Center the subject with balanced spacing (70-80% of canvas)
- Use bold, high-contrast colors that work on fabric
- Clean edges, well-defined shapes
- ${backgroundInstruction}`;

    const imageUrl = await generateDesignOnReplicate(enhancedPrompt, removeBackground, {
      bytes: imageBuffer,
      mimeType,
    });

    return { imageUrl, enhancedPrompt };
  }

  /**
   * Background instruction for a refinement. With removal off, the design keeps
   * what it has (including transparency) instead of gaining a new background.
   */
  private static getRefineBackgroundInstruction(removeBackground: boolean): string {
    if (removeBackground) {
      return this.getBackgroundInstruction(true);
    }
    return "Keep the image's existing background, or its transparency if it has none. Do not add a new background unless the request asks for one.";
  }

  /**
   * Iterate on a design the user already generated. Leaves out the
   * photo-to-merchandise instructions, which would compound with each round.
   * @param imageBuffer - The design to refine as ArrayBuffer
   * @param mimeType - The MIME type of the design
   * @param prompt - What the user wants changed
   * @param preservation - Level of preservation (0-100). Higher = stay closer to the design.
   * @param removeBackground - Whether to generate with transparent background
   */
  static async refineDesign(
    imageBuffer: ArrayBuffer,
    mimeType: string,
    prompt: string,
    preservation: number = 50,
    removeBackground: boolean = true,
  ): Promise<OpenAIImageGenerationResult> {
    const acceptanceResult = await acceptanceImageMock(prompt);
    if (acceptanceResult) return acceptanceResult;

    const preservationInstruction = this.getPreservationInstruction(preservation);
    const backgroundInstruction = this.getRefineBackgroundInstruction(removeBackground);

    const enhancedPrompt = `The provided image is an existing finished design. Iterate on it according to this request: "${prompt}". Apply only the requested change.

Preservation Level (${preservation}/100): ${preservationInstruction}

${backgroundInstruction}`;

    const imageUrl = await generateDesignOnReplicate(enhancedPrompt, removeBackground, {
      bytes: imageBuffer,
      mimeType,
    });

    return { imageUrl, enhancedPrompt };
  }

  /**
   * Generate an image from a text prompt only (no reference image)
   * Uses direct image generation without the vision analysis step.
   * @param prompt - The user's prompt for image generation
   * @param removeBackground - Whether to generate with transparent background
   */
  static async generateFromPrompt(
    prompt: string,
    removeBackground: boolean = true,
  ): Promise<OpenAIImageGenerationResult> {
    const acceptanceResult = await acceptanceImageMock(prompt);
    if (acceptanceResult) return acceptanceResult;

    const backgroundInstruction = this.getBackgroundInstruction(removeBackground);

    // Build a merchandise-optimized prompt
    const enhancedPrompt = `Create a merchandise design based on: "${prompt}".

Requirements:
- Center the subject with balanced spacing (70-80% of canvas)
- Use bold, high-contrast colors that work on fabric
- Clean edges, well-defined shapes
- ${backgroundInstruction}`;

    const imageUrl = await generateDesignOnReplicate(enhancedPrompt, removeBackground);

    return { imageUrl, enhancedPrompt };
  }
}
