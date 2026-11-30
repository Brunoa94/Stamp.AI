/**
 * TopTrustBanner
 *
 * Dark banner right below the navbar displaying key trust indicators.
 * Similar to AboutYou's top banner with shipping, returns, and payment info.
 * Sits in the page flow under the fixed header. Its labels fall in from the
 * top one after another whenever the banner scrolls into view.
 */

"use client";

import { useIntersectionObserver } from "@/shared/hooks/useIntersectionObserver";
import { TopTrustBannerItems } from "./TopTrustBannerItems";

/**
 * Ignore the strip behind the fixed header when checking visibility. Uses the
 * tallest --header-height (7rem at lg, on the 15px root of globals.css), since
 * rootMargin can't read CSS variables.
 */
const HEADER_ROOT_MARGIN = "-105px 0px 0px 0px";

export function TopTrustBanner() {
  const { ref, isVisible } = useIntersectionObserver<HTMLDivElement>({
    rootMargin: HEADER_ROOT_MARGIN,
    triggerOnce: false,
  });

  return (
    <div
      ref={ref}
      className="relative w-full overflow-hidden bg-(--color-stamp-chocolate) mt-2 py-2.5"
    >
      <TopTrustBannerItems isDropped={isVisible} />
    </div>
  );
}
