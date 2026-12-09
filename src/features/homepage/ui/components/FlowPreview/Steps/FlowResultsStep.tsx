"use client";

import { useTranslations } from "next-intl";
import { Span } from "@/features/ui/span";
import { FlowStepTitle } from "../Mock/FlowStepTitle";
import { FlowMockButton } from "../Mock/FlowMockButton";
import { FlowPhoto } from "../Mock/FlowPhoto";

interface PropsI {
  /** The scripted user hovers "Use this image" near the end of the step */
  isUseHighlighted: boolean;
}

/**
 * FlowResultsStep
 *
 * Step 04: the design generated from the dog photo pops in, with the photo
 * among the previous creations and the
 * "Use this image" / "Repeat" actions.
 */
export function FlowResultsStep({ isUseHighlighted }: PropsI) {
  const t = useTranslations("home.flowPreview.results");

  return (
    <div className="animate-flow-fade flex flex-col gap-3 px-6 py-6 sm:px-10">
      <FlowStepTitle messageKey="results.title" />

      <div className="animate-flow-pop size-56 self-center overflow-hidden rounded-lg border border-(--color-stamp-divider) shadow-(--shadow-stamp-card-hover) sm:size-70">
        <FlowPhoto photo="dogDesign" className="size-full object-cover" />
      </div>

      <Span variant="pill" className="font-semibold tracking-widest text-(--color-stamp-taupe)">
        {t("previous")}
      </Span>
      <div className="flex gap-2">
        <div className="size-11 overflow-hidden rounded-md border-2 border-(--color-stamp-gold)">
          <FlowPhoto photo="dogDesign" className="size-full object-cover" />
        </div>
        <div className="size-11 overflow-hidden rounded-md border border-(--color-stamp-chocolate)/10">
          <FlowPhoto photo="dogPhoto" className="size-full object-cover object-top" />
        </div>
      </div>

      <div className="flex gap-3">
        <FlowMockButton tone={isUseHighlighted ? "gold" : "dark"} className="flex-1">
          {t("use")}
        </FlowMockButton>
        <FlowMockButton tone="outline" className="flex-1">
          {t("repeat")}
        </FlowMockButton>
      </div>
    </div>
  );
}
