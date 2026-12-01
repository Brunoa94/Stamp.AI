import { getImageProps } from "next/image";
import { CATALOG_GALLERY_MAIN_SIZES } from "../../lib/constants/catalogGallery";
import { findCatalogProductForType } from "../../lib/helpers/findCatalogProductForType";
import type { CatalogDisplayProductT } from "../../lib/types/catalogPageTypes";

/**
 * CatalogTypeImagePreload
 *
 * Server-rendered preload, at high priority, of the main photo of the product
 * a `/catalog?type=<type>` link opens. The quick-view dialog only mounts after
 * hydration, so without this its photo (the page's LCP) starts loading late.
 * Uses the gallery's `sizes`, so the browser reuses the preloaded file. A
 * `<link>` element rather than `preload()`: React hoists it into the HTML,
 * where a `preload()` hint from this page only reaches the RSC payload.
 */

interface PropsI {
  products: CatalogDisplayProductT[];
  type: string | null;
}

export function CatalogTypeImagePreload({ products, type }: PropsI) {
  const imageUrl = findCatalogProductForType(products, type)?.imageUrls[0];
  if (!imageUrl) return null;

  const { props } = getImageProps({
    src: imageUrl,
    alt: "",
    fill: true,
    sizes: CATALOG_GALLERY_MAIN_SIZES,
  });

  return (
    <link
      rel="preload"
      as="image"
      href={props.src}
      imageSrcSet={props.srcSet}
      imageSizes={props.sizes}
      fetchPriority="high"
    />
  );
}
