/**
 * CheckoutSummarySection
 *
 * Sticky order-summary sidebar: cart items, promo code, price breakdown, and
 * the payment action for the selected method. Reuses useCheckoutPricing,
 * buildPrintifyLineItems and the shared PayPal button; the Stripe button is
 * the restyled variant (same underlying payment hook).
 */

import { useFormContext } from "react-hook-form";
import { useTranslations } from "next-intl";
import { Elements } from "@stripe/react-stripe-js";
import { getStripePromise } from "@/lib/stripe";
import { Heading } from "@/features/ui/heading";
import { useCheckoutPricing } from "@/features/checkout/lib/hooks/useCheckoutPricing";
import { buildPrintifyLineItems } from "@/features/checkout/lib/mappers/printifyLineItemsMapper";
import { CheckoutCartItems } from "./CheckoutCartItems";
import { CheckoutPromoCode } from "./CheckoutPromoCode";
import { CheckoutPriceBreakdown } from "./CheckoutPriceBreakdown";
import { CheckoutStripeButton } from "./CheckoutStripeButton";
import { CheckoutPayPalButton } from "./CheckoutPayPalButton";
import { CheckoutIdealButton } from "./CheckoutIdealButton";
import { Span } from "@/features/ui/span";
import type { CartWithItems } from "@/shared/types/cart";
import type { CheckoutFormData } from "@/features/checkout/lib/context/CheckoutFormContext";

interface CheckoutSummarySectionPropsI {
  cart: CartWithItems;
  cartId?: string;
  testMode?: boolean;
  selectedTestMethod?: string;
}

export function CheckoutSummarySection({
  cart,
  cartId,
  testMode = false,
  selectedTestMethod = "visa",
}: CheckoutSummarySectionPropsI) {
  const tSummary = useTranslations("checkout.summary");
  const { watch, formState } = useFormContext<CheckoutFormData>();
  const paymentMethod = watch("paymentMethod");
  const billingAddress = watch("billing");
  const shippingAddress = watch("shipping");
  const useShippingAddress = watch("useShippingAddress");
  const isFormValid = formState.isValid;

  const {
    subtotal,
    shipping,
    discount,
    total,
    totalInCents,
    appliedPromo,
    promoError,
    isApplyingPromo,
    applyPromoCode,
    clearPromoCode,
  } = useCheckoutPricing({ cart });

  const paymentShippingAddress =
    useShippingAddress && shippingAddress ? shippingAddress : billingAddress;
  const lineItems = buildPrintifyLineItems(cart.cart_items);
  // Only a validated, applied code reaches payment; the server re-checks it.
  const appliedPromoCode = appliedPromo?.isValid
    ? appliedPromo.appliedPromo?.code
    : undefined;
  const disablePayment = !isFormValid || cart.cart_items.length === 0 || total <= 0;

  return (
    <div className="sticky top-header-anchor rounded-xl border border-(--color-stamp-divider) bg-(--color-stamp-white) p-6 shadow-(--shadow-stamp-card) lg:p-8">
      <Heading
        as="h2"
        variant="sectionSlab"
        className="mb-6 text-(--color-stamp-chocolate)"
      >
        {tSummary.rich("title", {
          accent: (chunks) => (
            <Span variant="serif" className="text-(--color-stamp-gold-text)">{chunks}</Span>
          ),
        })}
      </Heading>

      <div className="space-y-6">
        <CheckoutCartItems items={cart.cart_items} />

        <div className="h-px bg-(--color-stamp-divider)" />

        <CheckoutPromoCode
          onApply={applyPromoCode}
          onClear={clearPromoCode}
          appliedCode={appliedPromo?.isValid ? watch("promoCode") : undefined}
          error={promoError}
          isApplying={isApplyingPromo}
        />

        <div className="h-px bg-(--color-stamp-divider)" />

        <CheckoutPriceBreakdown
          subtotal={subtotal}
          shipping={shipping}
          discount={discount}
          total={total}
        />

        {paymentMethod === "stripe" && paymentShippingAddress && (
          <Elements stripe={getStripePromise(testMode)}>
            <CheckoutStripeButton
              amount={totalInCents}
              shippingCostCents={Math.round(shipping * 100)}
              discountCents={Math.round(discount * 100)}
              promoCode={appliedPromoCode}
              cart={cart}
              lineItems={lineItems}
              shippingAddress={paymentShippingAddress}
              billingAddress={billingAddress}
              cartId={cartId}
              testMode={testMode}
              selectedTestMethod={selectedTestMethod}
              disabled={disablePayment}
            />
          </Elements>
        )}

        {paymentMethod === "paypal" && paymentShippingAddress && (
          <CheckoutPayPalButton
            cart={cart}
            cartId={cartId ?? null}
            amount={totalInCents}
            shippingCostCents={Math.round(shipping * 100)}
            discountCents={Math.round(discount * 100)}
              promoCode={appliedPromoCode}
            disabled={disablePayment}
          />
        )}

        {paymentMethod === "ideal" && paymentShippingAddress && (
          <CheckoutIdealButton
            cart={cart}
            cartId={cartId ?? null}
            amount={totalInCents}
            shippingCostCents={Math.round(shipping * 100)}
            discountCents={Math.round(discount * 100)}
              promoCode={appliedPromoCode}
            disabled={disablePayment}
          />
        )}
      </div>
    </div>
  );
}
