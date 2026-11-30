/**
 * Static content for the marketplace-style homepage sections (category tiles
 * and the gift-ideas mosaic): which CDN image each tile uses and which
 * translation key labels it. Copy lives in `home.*` in the message files;
 * the images are product photos already on the static-assets CDN, under
 * `home/stamp-wall/`.
 */

import { staticAssetUrl } from "@/shared/helpers/staticAssetUrl";

const WALL = staticAssetUrl("/home/stamp-wall");

/**
 * "Shop by category" tiles and the hero's product-type banners. Labels:
 * `home.categories.items.<id>`. Each opens its product in the catalog's
 * quick view (`CATALOG_PRODUCT_TYPES` in the catalog slice).
 */
export const HOME_CATEGORY_TILES = [
  { id: "tees", tone: "peach", src: `${WALL}/kid-tshirt-drawing.webp`, href: "/catalog?type=tees" },
  { id: "hoodies", tone: "sage", src: `${WALL}/hoodie-couple.webp`, href: "/catalog?type=hoodies" },
  { id: "mugs", tone: "sand", src: `${WALL}/mug-couple-cartoon.webp`, href: "/catalog?type=mugs" },
  { id: "totes", tone: "cream", src: `${WALL}/tote-pet-line-art.webp`, href: "/catalog?type=totes" },
  { id: "canvas", tone: "peach", src: `${WALL}/canvas-pet-renaissance.webp`, href: "/catalog?type=canvas" },
  { id: "kids", tone: "sage", src: `${WALL}/kid-tshirt-space.webp`, href: "/catalog?type=kids" },
] as const;

/**
 * Gift-idea mosaic. The first tile is the large one. Labels:
 * `home.giftIdeas.tiles.<id>`.
 */
export const GIFT_IDEA_TILES = [
  { id: "birthdays", src: `${WALL}/kid-tshirt-birthday.webp` },
  { id: "weddings", src: `${WALL}/canvas-wedding.webp` },
  { id: "pets", src: `${WALL}/mug-pet-portrait.webp` },
  { id: "family", src: `${WALL}/canvas-family.webp` },
  { id: "adventures", src: `${WALL}/tote-beach-quote.webp` },
] as const;
