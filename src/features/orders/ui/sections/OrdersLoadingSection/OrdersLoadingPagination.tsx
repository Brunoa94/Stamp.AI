import { cn } from "@/lib/utils";
import { ordersSkeletonBlockVariants } from "../../../lib/variants/ordersLoadingVariants";

/** Reserves the space of OrdersPagination while the orders load. */
export function OrdersLoadingPagination() {
  return (
    <div
      data-testid="orders-loading-pagination"
      className="mt-16 flex flex-col items-center justify-between gap-6 border-t border-(--color-stamp-divider) pt-8 md:flex-row"
    >
      <div className={cn(ordersSkeletonBlockVariants(), "h-5 w-48")} />
      <div className={cn(ordersSkeletonBlockVariants(), "h-10 w-56")} />
    </div>
  );
}
