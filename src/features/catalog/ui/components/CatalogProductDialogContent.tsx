"use client";

import type { ComponentProps } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import {
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/features/ui/dialog";
import { Button } from "@/features/ui/button";
import { List } from "@/features/ui/list";
import { Span } from "@/features/ui/span";
import { ColorSwatches } from "@/features/homepage/ui/components/ColorSwatches";
import type { CatalogDisplayProductT } from "../../lib/types/catalogPageTypes";
import { CatalogProductGallery } from "./CatalogProductGallery";
import { CatalogProductReviews } from "./CatalogProductReviews";

/**
 * CatalogProductDialogContent
 *
 * The body of a catalog product's quick-view dialog: Printify photo
 * gallery, SEO description and specs, price, available colors, the reviews
 * placeholder, and a CTA into the design studio. Rendered inside a Dialog
 * by CatalogProductDialog (opened from a card) and CatalogTypeDialog
 * (opened from a `?type=` link).
 */

interface PropsI {
  product: CatalogDisplayProductT;
  /** Where focus goes on close when there is no trigger to return to */
  onCloseAutoFocus?: ComponentProps<typeof DialogContent>["onCloseAutoFocus"];
}

export function CatalogProductDialogContent({ product, onCloseAutoFocus }: PropsI) {
  const t = useTranslations("catalog.dialog");

  return (
    <DialogContent
      onCloseAutoFocus={onCloseAutoFocus}
      className="max-h-[85vh] overflow-y-auto rounded-xl border border-(--color-stamp-divider) bg-(--color-stamp-white) p-6 shadow-(--shadow-stamp-modal) sm:max-w-3xl md:p-8"
    >
      <DialogHeader>
        <DialogTitle className="pr-8 font-heading text-2xl leading-tight font-normal tracking-tight text-(--color-stamp-chocolate) md:text-3xl">
          {product.displayName}
        </DialogTitle>
        <DialogDescription className="sr-only">
          {product.description ?? product.displayName}
        </DialogDescription>
      </DialogHeader>

      <div className="grid gap-8 sm:grid-cols-2">
        <CatalogProductGallery
          name={product.displayName}
          imageUrls={product.imageUrls}
        />

        <div className="flex flex-col gap-6">
          <div className="flex items-baseline gap-3">
            {product.isOnSale && product.originalPrice && (
              <Span
                variant="micro"
                className="text-(--color-stamp-taupe) line-through"
              >
                €{product.originalPrice.toFixed(2)}
              </Span>
            )}
            <Span
              variant="value"
              className={
                product.isOnSale
                  ? "text-(--color-stamp-gold-text)"
                  : "text-(--color-stamp-chocolate)"
              }
            >
              €{product.price.toFixed(2)}
            </Span>
          </div>

          {product.availableColors.length > 0 && (
            <div className="space-y-2">
              <Span
                as="div"
                variant="label"
                className="text-(--color-stamp-gold-text)"
              >
                {t("colorsLabel")}
              </Span>
              <ColorSwatches colors={product.availableColors} labels={product.colorLabels} />
            </div>
          )}

          {product.specs.length > 0 && (
            <div className="space-y-2">
              <Span
                as="div"
                variant="label"
                className="text-(--color-stamp-gold-text)"
              >
                {t("specsLabel")}
              </Span>
              <List className="list-disc space-y-1.5 pl-4 font-body text-sm leading-relaxed text-(--color-stamp-taupe)">
                {product.specs.map((spec) => (
                  <li key={spec}>{spec}</li>
                ))}
              </List>
            </div>
          )}

          <CatalogProductReviews />

          <Button asChild variant="primary-compact" className="mt-auto">
            <Link href="/stamp">{t("customizeCta")}</Link>
          </Button>
        </div>
      </div>
    </DialogContent>
  );
}
