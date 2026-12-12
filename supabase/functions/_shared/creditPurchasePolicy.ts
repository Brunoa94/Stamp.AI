import { ErrorCodes } from "./errors.ts";
import type { StripeModeT } from "./stripeConfig.ts";

/**
 * Credit purchases are off while the deployment runs checkout in test mode
 * (`CHECKOUT_TEST_MODE` set to "true"): a test card would otherwise buy
 * credits that spend real money on image generation.
 */
export function assertCreditPurchaseEnabled(
  checkoutTestMode: string | undefined = Deno.env.get("CHECKOUT_TEST_MODE"),
): void {
  if (checkoutTestMode === "true") {
    throw ErrorCodes.CREDIT_PURCHASE_DISABLED_TEST_MODE();
  }
}

/** Only a live payment adds credits; a Stripe test payment never does. */
export function grantsPurchasedCredits(stripeMode: StripeModeT): boolean {
  return stripeMode === "live";
}
