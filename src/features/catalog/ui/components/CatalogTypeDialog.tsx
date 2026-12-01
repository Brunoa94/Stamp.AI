"use client";

import type { RefObject } from "react";
import { Dialog } from "@/features/ui/dialog";
import { useCatalogTypeDialog } from "../../lib/hooks/useCatalogTypeDialog";
import type { CatalogDisplayProductT } from "../../lib/types/catalogPageTypes";
import { CatalogProductDialogContent } from "./CatalogProductDialogContent";

/**
 * CatalogTypeDialog
 *
 * Opens the quick-view dialog of the product a `/catalog?type=<type>` link
 * points at (the homepage's product-type banners) as soon as the catalog
 * loads. Closing it drops the parameter and leaves the full catalog. With no
 * trigger to return to, focus goes to `returnFocusRef` (the page heading).
 * Reads the query string, so the page renders it inside a Suspense boundary.
 */

interface PropsI {
  products: CatalogDisplayProductT[];
  returnFocusRef: RefObject<HTMLHeadingElement | null>;
}

export function CatalogTypeDialog({ products, returnFocusRef }: PropsI) {
  const { product, close } = useCatalogTypeDialog(products);

  if (!product) return null;

  return (
    <Dialog open onOpenChange={(open) => !open && close()}>
      <CatalogProductDialogContent
        product={product}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          returnFocusRef.current?.focus();
        }}
      />
    </Dialog>
  );
}
