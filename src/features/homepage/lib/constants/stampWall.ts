import { buildStampWallColumns } from "@/features/homepage/lib/helpers/stampWall";
import type { StampWallTileT } from "@/features/homepage/lib/types/stampWall";
import { staticAssetUrl } from "@/shared/helpers/staticAssetUrl";

const WALL = staticAssetUrl("/home/stamp-wall");

/**
 * Every product on the hero wall (320px crops of products-images on the static-assets CDN), with
 * product lines interleaved so the round-robin deal mixes them: no tile shares a
 * line with the next one or with the one nine places on (above it in its
 * column), wrapping round to the start. Tiles with a
 * `flipSrc` turn over from the customer's photo or logo to the printed product.
 */
const HERO_STAMP_WALL_TILES: readonly StampWallTileT[] = [
  { id: "mug-l", src: `${WALL}/mug-l-front.webp` },
  { id: "tote-k", src: `${WALL}/tote-k-hanging.webp` },
  { id: "mug-j", src: `${WALL}/mug-j-front.webp` },
  { id: "hoodie-a", src: `${WALL}/hoodie-a-front.webp` },
  { id: "mug-a", src: `${WALL}/mug-a-front.webp` },
  { id: "tote-b", src: `${WALL}/tote-b-photo.webp`, flipSrc: `${WALL}/tote-b-printed.webp` },
  { id: "mug-k", src: `${WALL}/mug-k-front.webp` },
  { id: "tote-n", src: `${WALL}/tote-n-hanging.webp` },
  { id: "mug-e", src: `${WALL}/mug-e-front.webp` },
  { id: "hoodie-g", src: `${WALL}/hoodie-g-back.webp` },
  { id: "mug-h", src: `${WALL}/mug-h-front.webp` },
  { id: "canvas-a", src: `${WALL}/canvas-a-side.webp` },
  { id: "mug-b", src: `${WALL}/mug-b-front.webp` },
  { id: "tote-c", src: `${WALL}/tote-c-photo.webp`, flipSrc: `${WALL}/tote-c-printed.webp` },
  { id: "mug-pet-portrait", src: `${WALL}/mug-pet-portrait.webp` },
  { id: "hoodie-e", src: `${WALL}/hoodie-e-front.webp` },
  { id: "mug-couple-cartoon", src: `${WALL}/mug-couple-cartoon.webp` },
  { id: "hoodie-k", src: `${WALL}/hoodie-k-back.webp` },
  { id: "mug-watercolor-cat", src: `${WALL}/mug-watercolor-cat.webp` },
  { id: "kid-b", src: `${WALL}/kid-t-shirt-b-photo.webp`, flipSrc: `${WALL}/kid-t-shirt-b-printed.webp` },
  { id: "mug-bestiary-owls", src: `${WALL}/mug-bestiary-owls.webp` },
  { id: "canvas-k", src: `${WALL}/canvas-k-front.webp` },
  { id: "mug-purple-fox-landscape", src: `${WALL}/mug-purple-fox-landscape.webp` },
  { id: "tote-m", src: `${WALL}/tote-m-front.webp` },
  { id: "mug-folk-art-deer", src: `${WALL}/mug-folk-art-deer.webp` },
  { id: "hoodie-j", src: `${WALL}/hoodie-j-front.webp` },
  { id: "tote-o", src: `${WALL}/tote-o-hanging.webp` },
  { id: "canvas-l", src: `${WALL}/canvas-l-side.webp` },
  { id: "mug-grumpy-woodblock-frog", src: `${WALL}/mug-grumpy-woodblock-frog.webp` },
  { id: "kid-g", src: `${WALL}/kid-t-shirt-g-front.webp` },
  { id: "mug-cubist-cow", src: `${WALL}/mug-cubist-cow.webp` },
  { id: "hoodie-c", src: `${WALL}/hoodie-c-front.webp` },
  { id: "kid-n", src: `${WALL}/kid-t-shirt-n-front.webp` },
  { id: "canvas-b", src: `${WALL}/canvas-b-front.webp` },
  { id: "tote-a", src: `${WALL}/tote-a-photo.webp`, flipSrc: `${WALL}/tote-a-printed.webp` },
  { id: "kid-l", src: `${WALL}/kid-t-shirt-l-front.webp` },
  { id: "mug-doodled-cats-pattern", src: `${WALL}/mug-doodled-cats-pattern.webp` },
  { id: "canvas-c", src: `${WALL}/canvas-c-side.webp` },
  { id: "tote-g", src: `${WALL}/tote-g-front.webp` },
  { id: "hoodie-l", src: `${WALL}/hoodie-l-front.webp` },
  { id: "mug-cambridge-landmarks", src: `${WALL}/mug-cambridge-landmarks.webp` },
  { id: "tote-botanical", src: `${WALL}/tote-botanical.webp` },
  { id: "kid-a", src: `${WALL}/kid-t-shirt-a-photo.webp`, flipSrc: `${WALL}/kid-t-shirt-a-printed.webp` },
  { id: "canvas-j", src: `${WALL}/canvas-j-side.webp` },
  { id: "hoodie-pet-portrait", src: `${WALL}/hoodie-pet-portrait.webp` },
  { id: "tote-pet-line-art", src: `${WALL}/tote-pet-line-art.webp` },
  { id: "kid-f", src: `${WALL}/kid-t-shirt-f-front.webp` },
  { id: "mug-chubby-cat-and-yarn", src: `${WALL}/mug-chubby-cat-and-yarn.webp` },
  { id: "canvas-d", src: `${WALL}/canvas-d-front.webp` },
  { id: "hoodie-couple", src: `${WALL}/hoodie-couple.webp` },
  { id: "mug-running-hare", src: `${WALL}/mug-running-hare.webp` },
  { id: "hoodie-mountain", src: `${WALL}/hoodie-mountain.webp` },
  { id: "tote-beach-quote", src: `${WALL}/tote-beach-quote.webp` },
  { id: "kid-m", src: `${WALL}/kid-t-shirt-m-back.webp` },
  { id: "canvas-e", src: `${WALL}/canvas-e-side.webp` },
  { id: "mug-natural-history-collage", src: `${WALL}/mug-natural-history-collage.webp` },
  { id: "hoodie-hocus-pocus-cat", src: `${WALL}/hoodie-hocus-pocus-cat.webp` },
  { id: "tote-espresso-frog", src: `${WALL}/tote-espresso-frog.webp` },
  { id: "kid-tshirt-drawing", src: `${WALL}/kid-tshirt-drawing.webp` },
  { id: "canvas-pet-renaissance", src: `${WALL}/canvas-pet-renaissance.webp` },
  { id: "kid-tshirt-birthday", src: `${WALL}/kid-tshirt-birthday.webp` },
  { id: "hoodie-no-worm-crow", src: `${WALL}/hoodie-no-worm-crow.webp` },
  { id: "canvas-family", src: `${WALL}/canvas-family.webp` },
  { id: "tote-huddled-ducks", src: `${WALL}/tote-huddled-ducks.webp` },
  { id: "canvas-wedding", src: `${WALL}/canvas-wedding.webp` },
  { id: "kid-tshirt-space", src: `${WALL}/kid-tshirt-space.webp` },
  { id: "mug-blue-ringed-octopus", src: `${WALL}/mug-blue-ringed-octopus.webp` },
  { id: "tote-fly-agaric-frog", src: `${WALL}/tote-fly-agaric-frog.webp` },
  { id: "mug-folk-cat-and-bird", src: `${WALL}/mug-folk-cat-and-bird.webp` },
  { id: "hoodie-mirrored-forest", src: `${WALL}/hoodie-mirrored-forest.webp` },
];

/**
 * Nine drifting columns, enough to span the tilted plane on wide screens. The
 * tiles are dealt twice so each column's single copy is taller than the plane
 * (the column renders that copy twice to loop).
 */
export const HERO_STAMP_WALL_COLUMNS = buildStampWallColumns(
  [...HERO_STAMP_WALL_TILES, ...HERO_STAMP_WALL_TILES],
  9,
);
