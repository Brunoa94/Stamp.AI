/**
 * Catalog Product Type Lookup
 *
 * Pure helper resolving the `type` query parameter of a catalog link to the
 * product whose quick-view dialog opens: the first product, in catalog order,
 * of the type's category (and kids or not, for t-shirts). Unknown types and
 * types with no product in the catalog resolve to null.
 */

import { CATALOG_PRODUCT_TYPES } from "../constants/catalogProductTypes";
import type { CatalogDisplayProductT } from "../types/catalogPageTypes";

const KIDS_TITLE_PATTERN = /\b(kids?|youth)\b/i;

function isCatalogProductType(
  type: string
): type is keyof typeof CATALOG_PRODUCT_TYPES {
  return Object.hasOwn(CATALOG_PRODUCT_TYPES, type);
}

export function findCatalogProductForType(
  products: CatalogDisplayProductT[],
  type: string | null
): CatalogDisplayProductT | null {
  if (!type || !isCatalogProductType(type)) {
    return null;
  }

  const productType: { category: string; isKids?: boolean } =
    CATALOG_PRODUCT_TYPES[type];

  return (
    products.find(
      (product) =>
        product.category === productType.category &&
        (productType.isKids === undefined ||
          // Match the English title: displayName is translated
          KIDS_TITLE_PATTERN.test(product.name) === productType.isKids)
    ) ?? null
  );
}
