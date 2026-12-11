import { useMutation } from "@tanstack/react-query";
import { IImageGenerationResult } from "@/shared/schemas/productCreateSchema";
import { ImageGenerationService } from "@/shared/services/imageGenerationService";
import { useErrorHandler } from "@/shared/hooks/useErrorHandler";
import type { ImageGenerationRequestPayload } from "@/shared/mappers/services/imageGenerationServiceMapper";

interface UseImageGenerationOptionsI {
  /** Translated toast shown on success; no toast when left out. */
  successMessage?: string;
}

/**
 * Generate AI image from form data
 */
export function useImageGeneration(options: UseImageGenerationOptionsI = {}) {
  const { successMessage } = options;
  const { handleError, handleSuccess } = useErrorHandler();

  return useMutation<
    IImageGenerationResult,
    Error,
    ImageGenerationRequestPayload
  >({
    mutationFn: async (data) => {
      // In React Query v5, automatic cancellation is handled internally
      // No need to manually pass the signal
      return await ImageGenerationService.generateImage(data);
    },
    // Every request spends a coin: a retry after a refunded failure would
    // charge again and run a second generation the user never sees.
    retry: false,
    onSuccess: (data) => {
      if (successMessage) {
        handleSuccess(successMessage);
      }
      return data;
    },
    onError: (error) => {
      handleError(error);
    },
  });
}
