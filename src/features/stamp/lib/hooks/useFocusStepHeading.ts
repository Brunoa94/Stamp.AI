import { useEffect, useRef, type RefObject } from "react";

/** The step's headings, outermost level first; a step's title is its h1 or h2, Generation and Production only have an h3 */
const STEP_HEADING_SELECTOR = "h1, h2, h3";

/** The first rendered heading in the step; one hidden by a breakpoint (display: none) has no client rects */
function findStepHeading(step: HTMLElement): HTMLElement | null {
  const headings = Array.from(step.querySelectorAll<HTMLElement>(STEP_HEADING_SELECTOR));
  return headings.find((heading) => heading.getClientRects().length > 0) ?? headings[0] ?? null;
}

/**
 * Moves focus to a flow step's heading when the step becomes the active one,
 * so keyboard and screen reader users land on the step that slid in instead
 * of staying on the previous step's (now inert) control. The heading gets
 * tabIndex -1 so it can take focus without entering the tab order. Not on
 * first render: opening the page keeps the browser's own focus.
 */
export function useFocusStepHeading(stepRef: RefObject<HTMLElement | null>, isActive: boolean) {
  const wasActive = useRef(isActive);

  useEffect(() => {
    const becameActive = isActive && !wasActive.current;
    wasActive.current = isActive;
    if (!becameActive || !stepRef.current) return;

    const heading = findStepHeading(stepRef.current);
    if (!heading) return;
    if (!heading.hasAttribute("tabindex")) heading.tabIndex = -1;
    // preventScroll: the slider moves by transform; scrolling its overflow-hidden frame would misalign it
    heading.focus({ preventScroll: true });
  }, [isActive, stepRef]);
}
