"use client";

import { Plus, ShoppingBag } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/features/ui/button";
import { useRegisterMobileAction } from "../../../lib/hooks/useMobileStepAction";

/**
 * ReviewActions
 *
 * Action buttons for adding to bag and creating another product. Bag it
 * carries the price.
 * On mobile, both actions are shown in the sticky footer.
 */

interface PropsI {
  price: string;
  isAddingToCart: boolean;
  onBagIt: () => void;
  onBagItAndCreateAnother: () => void;
}

export function ReviewActions({
  price,
  isAddingToCart,
  onBagIt,
  onBagItAndCreateAnother,
}: PropsI) {
  const t = useTranslations("stamp.finalReview");
  const bagItLabel = isAddingToCart ? t("adding") : t("bagItWithPrice", { price });

  // Register both actions for mobile sticky footer (Step 8)
  useRegisterMobileAction(8, {
    action: onBagIt,
    label: bagItLabel,
    disabled: isAddingToCart,
    loading: isAddingToCart,
    secondary: {
      action: onBagItAndCreateAnother,
      label: t("bagItAndCreateAnother"),
      disabled: isAddingToCart,
    },
  });

  return (
    <div className="hidden md:flex flex-col gap-3 md:gap-4">
      <Button
        variant="primary"
        onClick={onBagIt}
        disabled={isAddingToCart}
        className="w-full gap-3"
      >
        <ShoppingBag className="w-5 h-5" />
        {bagItLabel}
      </Button>
      <Button
        variant="secondary"
        onClick={onBagItAndCreateAnother}
        disabled={isAddingToCart}
        className="w-full gap-3 bg-(--color-stamp-white) whitespace-normal"
      >
        <Plus className="w-5 h-5" />
        {t("bagItAndCreateAnother")}
      </Button>
    </div>
  );
}
