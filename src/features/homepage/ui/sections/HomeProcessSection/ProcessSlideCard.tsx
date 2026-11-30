/**
 * ProcessSlideCard
 *
 * Phone card (below md) for a process step, sliding in from the right as
 * the page scrolls, with its neighbours peeking in at the edges.
 */

import type { HomeProcessStepType } from "../../../lib/constants/homepageContent";
import { ProcessMobileCardContent } from "./ProcessMobileCardContent";

interface PropsI {
  step: HomeProcessStepType;
  title: string;
  description: string;
  /** Horizontal offset as a percentage of the card's width */
  translateXPercent: number;
  opacity: number;
  scale: number;
  isActive: boolean;
}

export function ProcessSlideCard({
  step,
  title,
  description,
  translateXPercent,
  opacity,
  scale,
  isActive,
}: PropsI) {
  return (
    <div
      className="absolute inset-x-0 top-0 flex flex-col items-center"
      style={{
        transform: `translateX(${translateXPercent}%) scale(${scale})`,
        opacity,
        pointerEvents: isActive ? "auto" : "none",
        transition: "transform 0.15s ease-out, opacity 0.15s ease-out",
      }}
    >
      <ProcessMobileCardContent step={step} title={title} description={description} />
    </div>
  );
}
