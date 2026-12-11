/**
 * Run Stamp Generation
 *
 * The request and the recording shared by first generations (step 2) and
 * refinements (step 4). Neither function navigates or touches the store's
 * loading flags; the calling hook owns those.
 */

import { withTimeout } from "@/lib/promiseUtils";
import type { IImageGenerationResult } from "@/shared/schemas/productCreateSchema";
import type {
  GenerationModeT,
  ImageGenerationRequestPayload,
} from "@/shared/mappers/services/imageGenerationServiceMapper";
import { addStoredImage } from "../services/generatedImagesStorage";
import {
  DEFAULT_SYNTHESIS_STYLE,
  IMAGE_GENERATION_TIMEOUT_MS,
} from "../constants/imageGeneration";
import type { GeneratedResultType } from "../types/stampFlowTypes";
import {
  ImageGenerationTimeoutError,
  resolveReferenceImageFile,
} from "./imageGenerationHelpers";

interface RunStampGenerationParamsI {
  mutateAsync: (payload: ImageGenerationRequestPayload) => Promise<IImageGenerationResult>;
  referenceImageUrl: string | null;
  prompt: string;
  preservation: number;
  removeBackground: boolean;
  mode: GenerationModeT;
  timeoutMessage: string;
}

/** Resolve the reference file and run the request under the client timeout. */
export async function runStampGeneration({
  mutateAsync,
  referenceImageUrl,
  prompt,
  preservation,
  removeBackground,
  mode,
  timeoutMessage,
}: RunStampGenerationParamsI): Promise<IImageGenerationResult> {
  const imageFile = await resolveReferenceImageFile(referenceImageUrl);

  // The API route charges the coin
  return withTimeout(
    mutateAsync({
      image: imageFile ?? undefined,
      prompt,
      selectedStyle: DEFAULT_SYNTHESIS_STYLE,
      preservation,
      removeBackground,
      mode,
    }),
    IMAGE_GENERATION_TIMEOUT_MS,
    new ImageGenerationTimeoutError(timeoutMessage),
  );
}

interface GeneratedResultSettersI {
  addGeneratedResult: (result: GeneratedResultType) => void;
  setSelectedImageUrl: (url: string) => void;
  setEnhancedPrompt: (prompt: string) => void;
}

/** Add the result to the gallery, select it and save it (24h TTL). */
export function recordGeneratedResult(
  result: GeneratedResultType,
  { addGeneratedResult, setSelectedImageUrl, setEnhancedPrompt }: GeneratedResultSettersI,
): void {
  addGeneratedResult(result);
  setSelectedImageUrl(result.imageUrl);
  setEnhancedPrompt(result.enhancedPrompt);
  addStoredImage(result);
}
