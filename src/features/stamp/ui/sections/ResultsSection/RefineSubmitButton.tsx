import { useTranslations } from "next-intl";
import { Button } from "@/features/ui/button";
import { Span } from "@/features/ui/span";
import { useUserCoins } from "@/shared/queries/coinsQueries";
import { getCoinsOverlayState } from "../../../lib/helpers/coinsOverlayState";
import { SplitToneText } from "../../components/SplitToneText";

/**
 * RefineSubmitButton
 *
 * Submits a refinement. Shows the remaining balance; with no coins it is
 * disabled and says why. The panel only renders for
 * registered users, so the user is authenticated here.
 */

interface PropsI {
  isRefining: boolean;
  isPromptEmpty: boolean;
  onSubmit: () => void;
}

export function RefineSubmitButton({ isRefining, isPromptEmpty, onSubmit }: PropsI) {
  const t = useTranslations("stamp.results.refine");
  const tCoins = useTranslations("stamp.errors.coins");
  const { data: coinsData, isLoading: isCoinsLoading, isError: isCoinsError } = useUserCoins();
  const coins = coinsData?.coins ?? 0;

  const { showNoCoinsOverlay, canGenerate } = getCoinsOverlayState({
    isAuthLoading: false,
    isAuthenticated: true,
    isCoinsLoading,
    isCoinsError,
    hasCoins: coins > 0,
  });

  return (
    <div className="space-y-2">
      <Button
        type="button"
        variant="primary"
        onClick={onSubmit}
        disabled={isRefining || isPromptEmpty || !canGenerate}
        className="w-full"
      >
        {isRefining ? t("refining") : t("submit")}
      </Button>
      <Span variant="micro" className="block text-center">
        <SplitToneText tone="muted">
          {showNoCoinsOverlay ? tCoins("noCoins") : t("coinsLeft", { count: coins })}
        </SplitToneText>
      </Span>
    </div>
  );
}
