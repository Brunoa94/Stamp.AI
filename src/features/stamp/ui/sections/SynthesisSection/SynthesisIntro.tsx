import { ChangeEvent } from "react";
import { useTranslations } from "next-intl";
import { PromptInput } from "../../components/PromptInput";
import { CoinsDisplay } from "../../components/CoinsDisplay";
import { StampStepTitle } from "../../components/StampStepTitle";
import { StampTitleAccent } from "../../components/StampTitleAccent";

/**
 * SynthesisIntro
 *
 * The coins balance, the step title and the prompt input. SynthesisSection places it at the top
 * of the filter picker on mobile and in the form on tablet and desktop.
 */

interface PropsI {
  showCoins: boolean;
  prompt: string;
  maxPromptLength: number;
  onPromptChange: (e: ChangeEvent<HTMLTextAreaElement>) => void;
}

export function SynthesisIntro({ showCoins, prompt, maxPromptLength, onPromptChange }: PropsI) {
  const t = useTranslations("stamp.synthesis");

  return (
    <div className="mb-4 md:mb-8">
      {showCoins && (
        <CoinsDisplay className="mb-4 w-fit rounded-md border border-(--color-stamp-divider) bg-(--color-stamp-white) px-3 py-1.5 md:mb-6" />
      )}
      <StampStepTitle>
        {t.rich("title", {
          accent: (chunks) => <StampTitleAccent>{chunks}</StampTitleAccent>,
        })}
      </StampStepTitle>
      <PromptInput
        id="prompt-input"
        label={t("promptLabel")}
        placeholder={t("promptPlaceholder")}
        ariaLabel={t("promptAria")}
        value={prompt}
        onChange={onPromptChange}
        maxLength={maxPromptLength}
      />
    </div>
  );
}
