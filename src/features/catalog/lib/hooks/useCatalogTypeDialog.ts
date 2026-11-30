"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { CATALOG_TYPE_PARAM } from "../constants/catalogProductTypes";
import { findCatalogProductForType } from "../helpers/findCatalogProductForType";
import type { CatalogDisplayProductT } from "../types/catalogPageTypes";

/**
 * useCatalogTypeDialog
 *
 * The product a `/catalog?type=<type>` link opens in the quick-view dialog,
 * read from the query string, and `close`, which drops the parameter so the
 * dialog doesn't reopen on refresh or back. Uses history.replaceState, which
 * the App Router syncs into useSearchParams without a server round trip.
 */

export function useCatalogTypeDialog(products: CatalogDisplayProductT[]) {
  const searchParams = useSearchParams();
  const pathname = usePathname();

  const product = findCatalogProductForType(
    products,
    searchParams.get(CATALOG_TYPE_PARAM)
  );

  const close = () => {
    const params = new URLSearchParams(searchParams.toString());
    params.delete(CATALOG_TYPE_PARAM);
    const query = params.toString();
    window.history.replaceState(null, "", query ? `${pathname}?${query}` : pathname);
  };

  return { product, close };
}
