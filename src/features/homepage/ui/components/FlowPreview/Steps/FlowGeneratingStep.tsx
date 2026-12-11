import { Heading } from "@/features/ui/heading";
import { Span } from "@/features/ui/span";
import {
  flowGeneratingEtaVariants,
  flowGeneratingRootVariants,
  flowGeneratingTitleVariants,
  flowGeneratingTrackVariants,
} from "@/features/homepage/lib/variants/flowGeneratingVariants";
import type { FlowGeneratingToneType, FlowPhotoIdT } from "@/features/homepage/lib/types/flowPreview";
import { FlowPhoto } from "../Mock/FlowPhoto";

interface PropsI {
  tone: FlowGeneratingToneType;
  /** Photo the work starts from */
  fromPhoto: FlowPhotoIdT;
  /** Result, revealed top to bottom as progress grows */
  toPhoto: FlowPhotoIdT;
  title: string;
  eta: string;
  progressPct: number;
}

/**
 * FlowGeneratingStep
 *
 * Full-window loading screen: the result paints itself over the starting
 * photo behind a scan line, above a progress bar. Used for step 03 (dark,
 * photo → design) and step 07 (light, blank tee → printed tee).
 */
export function FlowGeneratingStep({ tone, fromPhoto, toPhoto, title, eta, progressPct }: PropsI) {
  const pendingPct = 100 - progressPct;

  return (
    <div className={flowGeneratingRootVariants({ tone })}>
      <div className="relative size-56 overflow-hidden rounded-lg bg-(--color-stamp-white) shadow-(--shadow-stamp-card-hover) sm:size-64">
        <FlowPhoto photo={fromPhoto} className="size-full object-cover object-top blur-xs saturate-50" />
        <div className="absolute inset-0" style={{ clipPath: `inset(0 0 ${pendingPct}% 0)` }}>
          <FlowPhoto photo={toPhoto} className="size-full object-cover" />
        </div>
        {progressPct < 100 && (
          <Span
            unstyled
            className="absolute inset-x-0 h-0.5 bg-(--color-stamp-gold) shadow-(--shadow-stamp-card-hover)"
            style={{ top: `${progressPct}%` }}
          />
        )}
      </div>
      <Heading as="div" variant="cardCompact" className={flowGeneratingTitleVariants({ tone })}>
        {title}
      </Heading>
      <Span unstyled className={flowGeneratingEtaVariants({ tone })}>
        {eta}
      </Span>
      <div className={flowGeneratingTrackVariants({ tone })}>
        <div className="h-full bg-(--color-stamp-gold)" style={{ width: `${progressPct}%` }} />
      </div>
    </div>
  );
}
