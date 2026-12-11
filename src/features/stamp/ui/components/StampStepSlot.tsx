"use client";

import { useRef, type ReactNode } from "react";
import { useFocusStepHeading } from "../../lib/hooks/useFocusStepHeading";

interface PropsI {
  isMounted: boolean;
  isActive: boolean;
  children: ReactNode;
}

/**
 * StampStepSlot
 *
 * One step's place in the stamp canvas slider: the step itself once it's
 * mounted (see useMountedStampSteps), otherwise an empty slide of the same
 * height so the slider's offsets stay right. Steps other than the active one
 * are inert, so their controls leave the tab order and the accessibility
 * tree while they're slid off; when a step becomes active, focus moves to
 * its heading (useFocusStepHeading).
 */
export function StampStepSlot({ isMounted, isActive, children }: PropsI) {
  const slotRef = useRef<HTMLDivElement>(null);
  useFocusStepHeading(slotRef, isActive && isMounted);

  if (!isMounted) return <div aria-hidden="true" className="h-full" />;

  return (
    // The heading is a focus target, not a control: no focus ring on it
    <div ref={slotRef} inert={!isActive} className="h-full [&_[tabindex='-1']:is(h1,h2,h3)]:outline-none">
      {children}
    </div>
  );
}
