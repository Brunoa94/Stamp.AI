"use client";

import { useTranslations } from "next-intl";
import { AlertCircle } from "lucide-react";
import { Button } from "@/features/ui/button";
import { CoinsOverlay } from "../../components/CoinsOverlay/CoinsOverlay";
import { CoinsOverlayShell } from "../../components/CoinsOverlay/CoinsOverlayShell";
import { useSkipGeneration } from "../../../lib/hooks/useSkipGeneration";
import { getCoinsOverlayState } from "../../../lib/helpers/coinsOverlayState";
import { useFocusPromptAfterSignIn } from "../../../lib/hooks/useFocusPromptAfterSignIn";

/**
 * SynthesisCoinsOverlays
 *
 * The login, no-coins and coins-load-error overlays. Each covers its nearest
 * positioned ancestor: SynthesisSection places them over the title and prompt
 * on mobile and over the whole form on tablet and desktop.
 */

interface PropsI {
  isAuthenticated: boolean;
  isAuthLoading: boolean;
  hasCoins: boolean;
  isCoinsLoading: boolean;
  isCoinsError: boolean;
  onRetryCoins: () => void;
}

export function SynthesisCoinsOverlays({ onRetryCoins, ...coins }: PropsI) {
  const tCoins = useTranslations("stamp.errors.coins");
  const { handleSkipGeneration, canSkip, hasCachedImages, hasUploadedImage } =
    useSkipGeneration();
  const { showLoginOverlay, showLoadErrorOverlay, showNoCoinsOverlay } =
    getCoinsOverlayState(coins);
  useFocusPromptAfterSignIn(showLoginOverlay, coins.isAuthenticated);
  const onSkip = canSkip ? handleSkipGeneration : undefined;

  return (
    <>
      {showLoginOverlay && (
        <CoinsOverlay
          variant="not-logged-in"
          onSkip={onSkip}
          hasCachedImages={hasCachedImages}
          hasUploadedImage={hasUploadedImage}
        />
      )}
      {showLoadErrorOverlay && (
        <CoinsOverlayShell
          testId="coins-overlay-load-error"
          icon={<AlertCircle className="h-8 w-8 text-(--color-stamp-error)" />}
          iconClassName="bg-(--color-stamp-error)/10"
          title={tCoins("loadFailed")}
          description={tCoins("loadFailedDescription")}
        >
          <Button variant="primary-compact" onClick={onRetryCoins}>{tCoins("retry")}</Button>
        </CoinsOverlayShell>
      )}
      {showNoCoinsOverlay && (
        <CoinsOverlay
          variant="no-coins"
          onSkip={onSkip}
          hasCachedImages={hasCachedImages}
          hasUploadedImage={hasUploadedImage}
        />
      )}
    </>
  );
}
