"use client";

import { useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { useQueryClient } from "@tanstack/react-query";
import { useStampGeneration, useStampSelectedImage } from "./useStampSelectors";
import { useImageGeneration as useImageGenerationMutation } from "@/shared/queries/imageGenerationQueries";
import { coinsKeys } from "@/shared/queries/coinsQueries";
import { useErrorHandler } from "@/shared/hooks/useErrorHandler";
import { AnalyticsService } from "@/shared/services/analyticsService";
import { mapRefineSubmitEvent } from "@/features/analytics/lib/mappers/stampFlowMappers";
import { logStampError } from "../helpers/stampLogger";
import { ImageGenerationTimeoutError } from "../helpers/imageGenerationHelpers";
import {
  recordGeneratedResult,
  runStampGeneration,
} from "../helpers/runStampGeneration";
import { IMAGE_GENERATION_TIMEOUT_MS } from "../constants/imageGeneration";

interface RefineInputI {
  /** The design to refine, pinned when the user submits. */
  sourceImageUrl: string;
  prompt: string;
  preservation: number;
  removeBackground: boolean;
}

/**
 * useStampRefine
 *
 * Refines a generated design on step 4 ("Your creation"). The selected design
 * is sent as the reference image with mode=refine. Unlike
 * useStampImageGeneration, it never navigates and leaves the store's
 * isGenerating/generationProgress alone: loading and errors stay on step 4.
 *
 * Resolves true when the refined design was added and selected.
 */
export function useStampRefine() {
  const t = useTranslations("stamp.results.refine");
  const tErrors = useTranslations("stamp.errors.imageGeneration");
  const { addGeneratedResult } = useStampGeneration();
  const { setSelectedImageUrl, setEnhancedPrompt } = useStampSelectedImage();
  const mutation = useImageGenerationMutation({ successMessage: t("success") });
  const { getErrorMessage } = useErrorHandler({ showToast: false });
  const queryClient = useQueryClient();

  // Rejects a double click before React re-renders with isPending.
  const lockRef = useRef(false);
  // The timeout is raised outside the mutation, so it is not in mutation.error.
  const [timeoutError, setTimeoutError] = useState<ImageGenerationTimeoutError | null>(null);

  const refine = async ({
    sourceImageUrl,
    prompt,
    preservation,
    removeBackground,
  }: RefineInputI): Promise<boolean> => {
    if (lockRef.current || !prompt.trim()) return false;
    lockRef.current = true;
    setTimeoutError(null);

    AnalyticsService.track(
      "stamp_refine_submit",
      mapRefineSubmitEvent({ promptLength: prompt.length, preservation, removeBackground }),
    );

    try {
      const result = await runStampGeneration({
        mutateAsync: mutation.mutateAsync,
        referenceImageUrl: sourceImageUrl,
        prompt,
        preservation,
        removeBackground,
        mode: "refine",
        timeoutMessage: tErrors("timeout", {
          seconds: Math.round(IMAGE_GENERATION_TIMEOUT_MS / 1000),
        }),
      });
      recordGeneratedResult(result, {
        addGeneratedResult,
        setSelectedImageUrl,
        setEnhancedPrompt,
      });
      return true;
    } catch (error) {
      const isTimeout = error instanceof ImageGenerationTimeoutError;
      if (isTimeout) {
        setTimeoutError(error);
      }
      logStampError({
        scope: "useStampRefine",
        event: isTimeout ? "refine_timeout" : "refine_failed",
        error,
      });
      return false;
    } finally {
      // Balance changed server-side (deduction, or refund on failure)
      queryClient.invalidateQueries({ queryKey: coinsKeys.all });
      lockRef.current = false;
    }
  };

  const error = timeoutError ?? mutation.error;

  return {
    refine,
    isRefining: mutation.isPending,
    /** Translated message for the inline error (API code, timeout or fallback). */
    errorMessage: error ? getErrorMessage(error, t("error")) : null,
  };
}
