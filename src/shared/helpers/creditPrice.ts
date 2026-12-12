import { CREDIT_PACKAGES, CUSTOM_CREDIT_PRICE_CENTS } from "@/shared/constants/credits";

/** Price in euros for `credits` credits: the package price, else 10 cents each. */
export function creditPrice(credits: number): number {
  const pkg = CREDIT_PACKAGES.find((p) => p.credits === credits);
  return pkg ? pkg.price : (credits * CUSTOM_CREDIT_PRICE_CENTS) / 100;
}
