import { FunctionError } from "./errors.ts";

/**
 * Credit prices. The server is the only source of truth for what a purchase
 * costs: create-credit-payment charges this amount and stripe-webhook only
 * grants credits for a payment that matches it. The buy-credits form shows the
 * same table (src/shared/constants/credits.ts), so change both together.
 */
export const CREDIT_CURRENCY = "eur";

const MIN_CREDITS = 10;
const CUSTOM_CREDIT_PRICE_CENTS = 10;
// Stripe's largest charge for a EUR payment.
const MAX_CHARGE_CENTS = 99_999_999;

/** Discounted package prices, keyed by credit count. */
const PACKAGE_PRICE_CENTS: Readonly<Record<number, number>> = {
  100: 999,
  250: 1999,
  500: 3499,
  1000: 5999,
};

const invalidCredits = () =>
  new FunctionError(400, "INVALID_CREDITS", `credits must be a whole number of at least ${MIN_CREDITS}`);

/** Price in cents for buying `credits` credits: the package price, else 10 cents each. */
export function creditPriceCents(credits: number): number {
  if (!Number.isSafeInteger(credits) || credits < MIN_CREDITS) throw invalidCredits();
  const cents = PACKAGE_PRICE_CENTS[credits] ?? credits * CUSTOM_CREDIT_PRICE_CENTS;
  if (cents > MAX_CHARGE_CENTS) throw invalidCredits();
  return cents;
}
