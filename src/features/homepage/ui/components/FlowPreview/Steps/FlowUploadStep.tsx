"use client";

import { Check, CloudUpload, MousePointer2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { Paragraph } from "@/features/ui/paragraph";
import { Span } from "@/features/ui/span";
import { cn } from "@/lib/utils";
import { FlowStepTitle } from "../Mock/FlowStepTitle";
import { FlowMockButton } from "../Mock/FlowMockButton";
import { FlowPhoto } from "../Mock/FlowPhoto";

interface PropsI {
  isDragging: boolean;
  isUploaded: boolean;
  /** Upload bar fill (0–100) */
  uploadPct: number;
}

/**
 * FlowUploadStep
 *
 * Step 01: the cursor drags the dog photo onto the drop zone and lets go;
 * the photo lands in the zone while its file row fills the upload bar.
 */
export function FlowUploadStep({ isDragging, isUploaded, uploadPct }: PropsI) {
  const t = useTranslations("home.flowPreview.upload");
  const isUploadDone = uploadPct >= 100;

  return (
    <div className="animate-flow-fade flex flex-col gap-4 px-6 py-8 sm:px-10">
      <FlowStepTitle messageKey="upload.title" />
      <Paragraph variant="caption" className="text-sm leading-relaxed text-(--color-stamp-chocolate)/80">
        {t("description")}
      </Paragraph>

      <div
        className={cn(
          "relative flex h-55 items-center justify-center rounded-lg border-2 border-dashed border-(--color-stamp-gold) transition-colors duration-300",
          isDragging ? "bg-(--color-stamp-cream)" : "bg-(--color-stamp-white)",
        )}
      >
        {isUploaded ? (
          <div className="animate-flow-pop h-full py-3">
            <FlowPhoto photo="dogPhoto" className="h-full w-auto rounded-md shadow-(--shadow-stamp-card-hover)" />
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2 text-center">
            <CloudUpload className="size-5.5 text-(--color-stamp-taupe)" strokeWidth={1.8} />
            <Span unstyled className="text-sm text-(--color-stamp-chocolate)">
              {t("dropTitle")}
            </Span>
            <Span variant="pill" className="font-semibold tracking-widest text-(--color-stamp-taupe)">
              {t("dropHint")}
            </Span>
          </div>
        )}

        {isDragging && (
          <div className="animate-flow-drag absolute left-1/2 top-6 w-20">
            <FlowPhoto photo="dogPhoto" className="w-full rounded-sm border-2 border-(--color-stamp-white) opacity-90 shadow-(--shadow-stamp-card-hover)" />
            <MousePointer2 className="absolute -bottom-2 -right-2 size-5 fill-(--color-stamp-chocolate) text-(--color-stamp-white)" />
          </div>
        )}
      </div>

      {isUploaded && (
        <div className="animate-flow-fade flex items-center gap-3 rounded-md border border-(--color-stamp-chocolate)/10 bg-(--color-stamp-white) px-3.5 py-2.5">
          <FlowPhoto photo="dogPhoto" className="h-9 w-auto rounded-xs" />
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <div className="flex items-baseline justify-between">
              <Span unstyled className="text-xs text-(--color-stamp-chocolate)">
                {t("fileName")}
              </Span>
              <Span unstyled className="text-2xs text-(--color-stamp-taupe)">
                {isUploadDone ? t("fileSize") : t("uploading", { pct: uploadPct })}
              </Span>
            </div>
            <div className="h-1 overflow-hidden rounded-full bg-(--color-stamp-chocolate)/10">
              <div className="h-full bg-(--color-stamp-gold)" style={{ width: `${uploadPct}%` }} />
            </div>
          </div>
          {isUploadDone && (
            <Span unstyled className="animate-flow-pop flex size-4.5 items-center justify-center rounded-full bg-(--color-stamp-success)">
              <Check className="size-2.5 text-(--color-stamp-white)" strokeWidth={3.5} />
            </Span>
          )}
        </div>
      )}

      <FlowMockButton tone={isUploadDone ? "gold" : "dark"} className="mt-1">
        {isUploaded ? t("next") : t("skip")}
      </FlowMockButton>
    </div>
  );
}
