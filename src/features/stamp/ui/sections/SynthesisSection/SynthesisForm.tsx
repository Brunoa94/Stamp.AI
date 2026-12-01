"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/features/ui/button";
import { Checkbox } from "@/features/ui/checkbox";
import { Label } from "@/features/ui/label";
import { InfoTooltip } from "@/features/ui/info-tooltip";
import { PreservationSlider } from "./PreservationSlider";
import { useSkipGeneration } from "../../../lib/hooks/useSkipGeneration";
import { useRegisterMobileAction } from "../../../lib/hooks/useMobileStepAction";
import { getCoinsOverlayState } from "../../../lib/helpers/coinsOverlayState";
import { SplitToneText } from "../../components/SplitToneText";

/**
 * SynthesisForm
 *
 * Right panel form with all synthesis controls
 *
 * Coins Integration:
 * - Shows login overlay if not authenticated (with skip option)
 * - Shows no coins overlay if coins depleted (with skip option)
 * - Disables Generate button if no coins or not authenticated
 */

interface PropsI {
  /** The title and prompt; SynthesisSection passes it here on tablet and desktop only */
  intro?: ReactNode;
  /** The coins overlays; SynthesisSection passes them here on tablet and desktop only */
  overlays?: ReactNode;
  prompt: string;
  preservation: number;
  removeBackground: boolean;
  isGenerating: boolean;
  isAuthenticated: boolean;
  isAuthLoading: boolean;
  hasCoins: boolean;
  isCoinsLoading: boolean;
  isCoinsError: boolean;
  onPreservationChange: (value: number) => void;
  onRemoveBackgroundChange: (value: boolean) => void;
  onGenerate: () => void;
}

export function SynthesisForm({
  intro,
  overlays,
  prompt,
  preservation,
  removeBackground,
  isGenerating,
  isAuthenticated,
  isAuthLoading,
  hasCoins,
  isCoinsLoading,
  isCoinsError,
  onPreservationChange,
  onRemoveBackgroundChange,
  onGenerate,
}: PropsI) {
  const t = useTranslations("stamp.synthesis");
  const { handleSkipGeneration, canSkip, hasUploadedImage } =
    useSkipGeneration();

  const { showLoginOverlay, showNoCoinsOverlay, canGenerate } =
    getCoinsOverlayState({
      isAuthLoading,
      isAuthenticated,
      isCoinsLoading,
      isCoinsError,
      hasCoins,
    });
  // Both overlays carry their own skip button.
  const showInlineSkip = canSkip && !showLoginOverlay && !showNoCoinsOverlay;

  const skipLabel = hasUploadedImage
    ? t("skipWithUploadedImage")
    : t("skipWithCachedImages");

  // Register actions for mobile sticky footer (Step 2): Stamp It, then the skip below it
  useRegisterMobileAction(2, {
    action: onGenerate,
    label: isGenerating ? t("generating") : t("generate"),
    disabled: isGenerating || !prompt.trim() || !canGenerate,
    loading: isGenerating,
    secondary: showInlineSkip
      ? { action: handleSkipGeneration, label: skipLabel }
      : undefined,
  });

  return (
    <div className="relative p-6 pb-28 md:pb-6 md:p-10 lg:p-16 xl:p-24 flex flex-col justify-center bg-(--color-stamp-white) md:bg-transparent">
      {intro}

      {/* Form Fields */}
      <div className="space-y-4 md:space-y-8 mb-6 md:mb-12">
        <PreservationSlider
          value={preservation}
          onChange={onPreservationChange}
        />
        <div className="flex items-center gap-3">
          <Checkbox
            id="removeBackground"
            checked={removeBackground}
            onCheckedChange={(checked) =>
              onRemoveBackgroundChange(checked === true)
            }
            aria-label={t("removeBackgroundAria")}
            className="rounded-sm border-(--color-stamp-taupe) bg-(--color-stamp-white) focus-visible:ring-(--color-stamp-chocolate) data-[state=checked]:border-(--color-stamp-chocolate) data-[state=checked]:bg-(--color-stamp-chocolate) data-[state=checked]:text-(--color-stamp-white)"
          />
          <Label
            htmlFor="removeBackground"
            variant="section"
            className="cursor-pointer"
          >
            <SplitToneText tone="muted">
              {t("removeBackgroundLabel")}
            </SplitToneText>
          </Label>
          <InfoTooltip
            content={t("removeBackgroundTooltip")}
            className="rounded-full bg-(--color-stamp-white) p-0.5"
          />
        </div>
      </div>

      {/* Generate Button - hidden on mobile */}
      <div className="hidden md:block space-y-4">
        <Button
          variant="primary"
          onClick={onGenerate}
          disabled={isGenerating || !prompt.trim() || !canGenerate}
          className="w-full"
        >
          {isGenerating ? t("generating") : t("generate")}
        </Button>

        {/* Skip generation option - shown when user can proceed without AI */}
        {showInlineSkip && (
          <Button
            variant="ghost-stamp"
            onClick={handleSkipGeneration}
            className="w-full whitespace-normal"
          >
            <SplitToneText tone="muted">{skipLabel}</SplitToneText>
          </Button>
        )}
      </div>

      {overlays}
    </div>
  );
}
