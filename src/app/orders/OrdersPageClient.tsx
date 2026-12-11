"use client";

import { ProtectedRoute } from "@/features/auth/ProtectedRoute";
import OrdersContent from "@/features/orders/ui/OrdersContent";

export default function OrdersPageClient() {
  return (
    // The page's own skeleton stands in while the session is checked, so the
    // auth check and the orders load read as one loading state (no swap from
    // a spinner to a skeleton that moves the footer).
    <ProtectedRoute fallback={<OrdersContent />}>
      <OrdersContent />
    </ProtectedRoute>
  );
}
