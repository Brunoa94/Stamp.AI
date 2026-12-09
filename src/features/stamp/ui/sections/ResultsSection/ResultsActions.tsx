"use client";

import { useTranslations } from "next-intl";
import { Button } from "@/features/ui/button";
import { useRegisterMobileAction } from "../../../lib/hooks/useMobileStepAction";

/**
 * ResultsActions
 *
 * Action buttons for using the design or starting over from the photo.
 * On mobile, both actions are shown in the sticky footer.
 */

interface PropsI {
  canProceed: boolean;
  onUseProtocol: () => void;
  onReSynthesize: () => void;
  /** Locks both actions while a refinement runs. */
  disabled: boolean;
}

export function ResultsActions({
  canProceed,
  onUseProtocol,
  onReSynthesize,
  disabled,
}: PropsI) {
  const t = useTranslations("stamp.results");

  // Register both actions for mobile sticky footer (Step 4)
  useRegisterMobileAction(4, {
    action: onUseProtocol,
    label: t("useProtocol"),
    disabled: !canProceed || disabled,
    loading: disabled,
    secondary: { action: onReSynthesize, label: t("reSynthesize"), disabled },
  });

  return (
    <div className="hidden md:flex gap-4 md:gap-6">
      <Button
        variant="primary"
        onClick={onUseProtocol}
        disabled={!canProceed || disabled}
        className="flex-1 px-4 md:px-4 whitespace-normal"
      >
        {t("useProtocol")}
      </Button>
      <Button
        variant="secondary"
        onClick={onReSynthesize}
        disabled={disabled}
        className="flex-1 bg-(--color-stamp-white) px-4 md:px-4 whitespace-normal"
      >
        {t("reSynthesize")}
      </Button>
    </div>
  );
}
