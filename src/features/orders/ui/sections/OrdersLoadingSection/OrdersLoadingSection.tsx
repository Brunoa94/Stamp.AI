import { useTranslations } from "next-intl";
import { ORDERS_ITEMS_PER_PAGE } from "../../../lib/constants/pagination";
import { OrdersLoadingCard } from "./OrdersLoadingCard";
import { OrdersLoadingPagination } from "./OrdersLoadingPagination";

/**
 * Skeleton for a full page of orders. It matches the loaded list's height so
 * the footer does not jump when the orders arrive (CLS).
 */
export function OrdersLoadingSection() {
  const t = useTranslations("orders.loading");

  return (
    <section aria-label={t("ariaLabel")} aria-busy="true" role="status">
      <div className="space-y-4">
        {Array.from({ length: ORDERS_ITEMS_PER_PAGE }).map((_, idx) => (
          <OrdersLoadingCard key={idx} />
        ))}
      </div>
      <OrdersLoadingPagination />
    </section>
  );
}
