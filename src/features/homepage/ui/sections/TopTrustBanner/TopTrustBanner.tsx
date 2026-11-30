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

/** Ignore the strip behind the fixed header (h-header) when checking visibility */
const HEADER_ROOT_MARGIN = "-96px 0px 0px 0px";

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
