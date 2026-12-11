import { useTranslations } from "next-intl";
import { Checkbox } from "@/features/ui/checkbox";
import { Label } from "@/features/ui/label";
import { InfoTooltip } from "@/features/ui/info-tooltip";
import { SplitToneText } from "./SplitToneText";

/**
 * RemoveBackgroundField
 *
 * The remove-background checkbox with its label and tooltip. Step 2 and the
 * step-4 refine panel are mounted together, so each passes its own id.
 */

interface PropsI {
  id: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  disabled?: boolean;
}

export function RemoveBackgroundField({
  id,
  checked,
  onCheckedChange,
  disabled,
}: PropsI) {
  const t = useTranslations("stamp.synthesis");

  return (
    <div className="flex items-center gap-3">
      <Checkbox
        id={id}
        checked={checked}
        onCheckedChange={(value) => onCheckedChange(value === true)}
        disabled={disabled}
        aria-label={t("removeBackgroundAria")}
        className="rounded-sm border-(--color-stamp-taupe) bg-(--color-stamp-white) focus-visible:ring-(--color-stamp-chocolate) data-[state=checked]:border-(--color-stamp-chocolate) data-[state=checked]:bg-(--color-stamp-chocolate) data-[state=checked]:text-(--color-stamp-white)"
      />
      <Label htmlFor={id} variant="section" className="cursor-pointer">
        <SplitToneText tone="muted">{t("removeBackgroundLabel")}</SplitToneText>
      </Label>
      <InfoTooltip
        content={t("removeBackgroundTooltip")}
        className="rounded-full bg-(--color-stamp-white) p-0.5"
      />
    </div>
  );
}
