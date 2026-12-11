import type {
  IImageGenerationResult,
  IProductCreateForm,
} from "@/shared/schemas/productCreateSchema";

interface ImageGenerationResponse {
  success: boolean;
  imageUrl: string;
  enhancedPrompt: string;
  originalPrompt: string;
}

/** "refine" iterates on a generated design instead of editing a photo. */
export type GenerationModeT = "initial" | "refine";

export interface ImageGenerationRequestPayload extends Omit<IProductCreateForm, "image"> {
  /** Reference image; left out for prompt-only generation */
  image?: File;
  selectedStyle?: string;
  preservation?: number;
  removeBackground?: boolean;
  mode?: GenerationModeT;
}

export class ImageGenerationServiceMapper {
  /**
   * Map product create form to FormData for API request
   */
  static mapFormDataToRequest(data: ImageGenerationRequestPayload): FormData {
    const formData = new FormData();
    formData.append("prompt", data.prompt);
    if (data.image) {
      formData.append("image", data.image);
    }

    if (data.selectedStyle) {
      formData.append("selectedStyle", data.selectedStyle);
    }

    if (typeof data.preservation === "number") {
      formData.append("preservation", String(data.preservation));
    }

    if (typeof data.removeBackground === "boolean") {
      formData.append("removeBackground", String(data.removeBackground));
    }

    if (data.mode) {
      formData.append("mode", data.mode);
    }

    return formData;
  }

  /**
   * Map API response to IImageGenerationResult
   */
  static mapResponseToResult(
    response: ImageGenerationResponse,
  ): IImageGenerationResult {
    return {
      imageUrl: response.imageUrl,
      enhancedPrompt: response.enhancedPrompt,
      originalPrompt: response.originalPrompt,
    };
  }

  /**
   * Validate response has required fields
   */
  static validateResponse(response: ImageGenerationResponse): boolean {
    return !!(
      response.success &&
      response.imageUrl &&
      response.enhancedPrompt &&
      response.originalPrompt
    );
  }
}
