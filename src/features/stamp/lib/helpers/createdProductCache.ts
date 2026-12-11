import type {
  MockupImageType,
  PlacementParamsType,
} from "../types/stampFlowTypes";

/**
 * Created product cache
 *
 * Remembers, per browser tab, the Printify product made for one design so
 * pressing "Create product" again with nothing changed reopens it on review
 * instead of creating a duplicate. The key covers everything that shapes the
 * product (design image, options, placements), so a new design or a moved
 * placement creates a new product.
 */

export interface CreatedProductRequestT {
  blueprintId: number;
  printProviderId: number;
  fabricColor: string;
  size: string;
  imageUrl: string;
  printPositions?: { position: string; placement: PlacementParamsType }[];
}

export interface CreatedProductT {
  productId: string;
  variantId?: number;
  mockupImageUrl?: string;
  mockupImages: MockupImageType[];
}

const KEY_PREFIX = "stamp_product_";

export function createdProductCacheKey(request: CreatedProductRequestT): string {
  const { blueprintId, printProviderId, fabricColor, size, imageUrl } = request;
  return KEY_PREFIX + JSON.stringify([
    blueprintId,
    printProviderId,
    fabricColor,
    size,
    imageUrl,
    request.printPositions ?? [],
  ]);
}

export function readCreatedProduct(key: string): CreatedProductT | null {
  try {
    const stored: unknown = JSON.parse(sessionStorage.getItem(key) ?? "null");
    if (
      typeof stored === "object" && stored !== null && "productId" in stored &&
      typeof stored.productId === "string"
    ) {
      return stored as CreatedProductT;
    }
  } catch {
    // An unreadable entry is treated as a miss: the product is created again.
  }
  return null;
}

export function saveCreatedProduct(key: string, product: CreatedProductT) {
  try {
    sessionStorage.setItem(key, JSON.stringify(product));
  } catch {
    // Storage full or blocked: the next click creates a new product instead.
  }
}
