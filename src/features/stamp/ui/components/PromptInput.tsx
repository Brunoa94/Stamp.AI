import { ChangeEvent } from "react";
import { useTranslations } from "next-intl";
import { Label } from "@/features/ui/label";
import { Textarea } from "@/features/ui/textarea";
import { Span } from "@/features/ui/span";
import { SplitToneText } from "./SplitToneText";

/**
 * PromptInput
 *
 * Textarea for entering a generation prompt with character counter. Used by
 * step 2 and by the refine panel on step 4, which are mounted at the same
 * time, so each passes its own id.
 */

interface PropsI {
  id: string;
  label: string;
  placeholder: string;
  ariaLabel: string;
  value: string;
  onChange: (e: ChangeEvent<HTMLTextAreaElement>) => void;
  maxLength: number;
  disabled?: boolean;
}

export function PromptInput({
  id,
  label,
  placeholder,
  ariaLabel,
  value,
  onChange,
  maxLength,
  disabled,
}: PropsI) {
  const t = useTranslations("stamp.synthesis");

  return (
    <div>
      <Label htmlFor={id} variant="section" className="mb-3">
        <SplitToneText tone="muted">{label}</SplitToneText>
      </Label>
      <Textarea
        id={id}
        value={value}
        onChange={onChange}
        maxLength={maxLength}
        disabled={disabled}
        className="h-24 w-full resize-none rounded-lg border-(--color-stamp-divider) bg-(--color-stamp-white) px-3 py-3 text-sm text-(--color-stamp-chocolate) placeholder:text-(--color-stamp-taupe) focus-visible:border-(--color-stamp-chocolate) focus-visible:ring-(--color-stamp-chocolate)/15 md:text-sm"
        placeholder={placeholder}
        aria-label={ariaLabel}
      />
      <div className="flex justify-end mt-2">
        <Span variant="micro">
          <SplitToneText tone="muted">
            {t("counter", { count: value.length, max: maxLength })}
          </SplitToneText>
        </Span>
      </div>
    </div>
  );
}
