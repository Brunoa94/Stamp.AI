/**
 * ProcessMobileCard
 *
 * Tablet card (md to lg) for a process step, sliding up as the page scrolls.
 */

import type { HomeProcessStepType } from "../../../lib/constants/homepageContent";
import { ProcessMobileCardContent } from "./ProcessMobileCardContent";

interface ProcessMobileCardPropsI {
  step: HomeProcessStepType;
  title: string;
  description: string;
  translateY: number;
  opacity: number;
  scale: number;
  isActive: boolean;
}

export function ProcessMobileCard({
  step,
  title,
  description,
  translateY,
  opacity,
  scale,
  isActive,
}: ProcessMobileCardPropsI) {
  return (
    <div
      className="absolute inset-x-0 flex flex-col items-center"
      style={{
        transform: `translateY(${translateY}px) scale(${scale})`,
        opacity,
        pointerEvents: isActive ? "auto" : "none",
        transition: "transform 0.15s ease-out, opacity 0.15s ease-out",
      }}
    >
      <ProcessMobileCardContent step={step} title={title} description={description} />
    </div>
  );
}
