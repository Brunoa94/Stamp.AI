"use client";

import { Dialog } from "@/features/ui/dialog";
import { useCatalogTypeDialog } from "../../lib/hooks/useCatalogTypeDialog";
import type { CatalogDisplayProductT } from "../../lib/types/catalogPageTypes";
import { CatalogProductDialogContent } from "./CatalogProductDialogContent";

/**
 * CatalogTypeDialog
 *
 * Opens the quick-view dialog of the product a `/catalog?type=<type>` link
 * points at (the homepage's product-type banners) as soon as the catalog
 * loads. Closing it drops the parameter and leaves the full catalog. Reads
 * the query string, so the page renders it inside a Suspense boundary.
 */

interface PropsI {
  products: CatalogDisplayProductT[];
}

export function CatalogTypeDialog({ products }: PropsI) {
  const { product, close } = useCatalogTypeDialog(products);

  if (!product) return null;

  return (
    <Dialog open onOpenChange={(open) => !open && close()}>
      <CatalogProductDialogContent product={product} />
    </Dialog>
  );
}
