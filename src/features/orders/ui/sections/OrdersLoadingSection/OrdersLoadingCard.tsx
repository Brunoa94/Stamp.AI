import { cn } from "@/lib/utils";
import { ordersSkeletonBlockVariants } from "../../../lib/variants/ordersLoadingVariants";

/**
 * Placeholder with the same frame, padding and block heights as
 * OrdersListItem at every breakpoint, so the list does not grow when the
 * real cards replace it.
 */
export function OrdersLoadingCard() {
  return (
    <div
      data-testid="orders-loading-card"
      className="rounded-xl border border-(--color-stamp-divider) bg-(--color-stamp-white) p-4 sm:p-6"
    >
      <div className="flex flex-col gap-6 lg:flex-row lg:items-center">
        <div
          className={cn(ordersSkeletonBlockVariants(), "h-32 w-full flex-none lg:w-32")}
        />
        <div className={cn(ordersSkeletonBlockVariants(), "h-56 w-full md:h-29 lg:flex-1")} />
        <div
          className={cn(ordersSkeletonBlockVariants(), "h-24 w-full lg:w-40 lg:shrink-0")}
        />
      </div>
    </div>
  );
}
