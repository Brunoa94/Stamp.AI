"use client";

import type { ReactNode } from "react";
import { Dialog, DialogTrigger } from "@/features/ui/dialog";
import type { CatalogDisplayProductT } from "../../lib/types/catalogPageTypes";
import { CatalogProductDialogContent } from "./CatalogProductDialogContent";

/**
 * CatalogProductDialog
 *
 * Quick-view dialog for a catalog product (CatalogProductDialogContent).
 * Its child is the trigger, so closing the dialog returns focus to it.
 */

interface PropsI {
  product: CatalogDisplayProductT;
  /** The element that opens the dialog */
  children: ReactNode;
}

export function CatalogProductDialog({ product, children }: PropsI) {
  return (
    <Dialog>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <CatalogProductDialogContent product={product} />
    </Dialog>
  );
}
