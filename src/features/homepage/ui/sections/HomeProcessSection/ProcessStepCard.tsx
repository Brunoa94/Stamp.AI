/**
 * ProcessStepCard
 *
 * Card for a process step below lg, positioned as the page scrolls: it slides
 * in sideways on phones and up on tablets. One element serves both, with the
 * breakpoint picking which pair of CSS variables applies, so each step is
 * rendered once. Cards other than the active one are inert, which also hides
 * them from assistive technology.
 */

import type { CSSProperties } from "react";
import type { HomeProcessStepType } from "../../../lib/constants/homepageContent";
import { ProcessMobileCardContent } from "./ProcessMobileCardContent";

interface CardPlacementI {
  transform: string;
  opacity: number;
}

interface PropsI {
  step: HomeProcessStepType;
  badge: string;
  title: string;
  description: string;
  /** Below md: the sideways slide */
  phone: CardPlacementI;
  /** md to lg: the vertical slide */
  tablet: CardPlacementI;
  isActive: boolean;
}

export function ProcessStepCard({
  step,
  badge,
  title,
  description,
  phone,
  tablet,
  isActive,
}: PropsI) {
  return (
    <div
      inert={!isActive}
      className="absolute inset-x-0 top-0 flex flex-col items-center opacity-(--phone-opacity) transition-[transform,opacity] duration-150 ease-out [transform:var(--phone-transform)] motion-reduce:transition-none md:opacity-(--tablet-opacity) md:[transform:var(--tablet-transform)]"
      style={
        {
          "--phone-transform": phone.transform,
          "--phone-opacity": phone.opacity,
          "--tablet-transform": tablet.transform,
          "--tablet-opacity": tablet.opacity,
        } as CSSProperties
      }
    >
      <ProcessMobileCardContent
        step={step}
        badge={badge}
        title={title}
        description={description}
      />
    </div>
  );
}
