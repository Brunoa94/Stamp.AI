import type { ProductCategory } from "@/shared/helpers/productCategoryDetector";

/**
 * Product types the catalog can open straight from a link
 * (`/catalog?type=<type>`), e.g. the homepage's product-type banners. Each
 * type names the category of the product it opens; tees and kids are both
 * t-shirts, told apart by whether the product is the kids' one.
 */
export const CATALOG_PRODUCT_TYPES = {
  tees: { category: "tshirt", isKids: false },
  hoodies: { category: "hoodie" },
  mugs: { category: "mug" },
  totes: { category: "totebag" },
  canvas: { category: "canvas" },
  kids: { category: "tshirt", isKids: true },
} as const satisfies Record<string, { category: ProductCategory; isKids?: boolean }>;

export type CatalogProductTypeT = keyof typeof CATALOG_PRODUCT_TYPES;

/** Query parameter holding the product type to open */
export const CATALOG_TYPE_PARAM = "type";
