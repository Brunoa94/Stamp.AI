/**
 * Print Area Configuration
 *
 * Defines the print area rectangles for each product category,
 * used in the placement preview component.
 */

import type { CategoryType, OrientationType } from "./silhouetteConfig";

export interface AreaRect {
  left: string;
  top: string;
  width: string;
  height: string;
}

/**
 * Scale multipliers for categories whose print size differs from the
 * placement the user picks.
 *
 * Pillow (229): the server always prints at scale 0.35 of the 4650px-wide
 * front+back area, i.e. 70% of the 2325px front face, whatever the user
 * picks, so the preview shows the design at that size.
 */
export const SCALE_MULTIPLIERS: Partial<Record<CategoryType, number>> = {
  pillow: 0.7,
};

/*
 * Rectangles are percentages of the preview frame, measured from real
 * Printify mockups: a product was created with an image filling its whole
 * print area (x 0.5, y 0.5, scale 1) and the printed box was measured
 * against the product outline, then mapped onto the silhouette in
 * silhouetteConfig.ts. Each box keeps its print area's aspect ratio, so a
 * design shows at the size it prints. The vertical frame is 5:6 (the
 * 100x120 viewBox), the horizontal one 6:5 and the square one 1:1.
 */

/** Unisex Softstyle tee (145) and other adult tees: 3709x4203 front/back. */
const APPAREL_AREAS: Record<string, AreaRect> = {
  front: { left: "26%", top: "29%", width: "48%", height: "45.5%" },
  back: { left: "27%", top: "25%", width: "46.4%", height: "43.8%" },
  neck: { left: "40%", top: "10%", width: "20%", height: "10%" },
  left_sleeve: { left: "4%", top: "22%", width: "15%", height: "13%" },
  right_sleeve: { left: "81%", top: "22%", width: "15%", height: "13%" },
};

/** Blueprints whose print areas differ from the adult tee's. */
const BLUEPRINT_AREAS: Record<number, Record<string, AreaRect>> = {
  // Kids Heavy Cotton tee: 2244x2735, a much smaller share of the shirt
  157: {
    front: { left: "34.7%", top: "33.9%", width: "29.3%", height: "29.8%" },
    back: { left: "34.7%", top: "30%", width: "29.3%", height: "29.8%" },
  },
  // Midweight fleece hoodie: landscape 3709x2472 front above the pocket
  1525: {
    front: { left: "27.9%", top: "32.7%", width: "41.6%", height: "23.1%" },
  },
};

/** Tote (1389): the front face, which is square. */
const TOTE_AREAS: Record<string, AreaRect> = {
  front: { left: "20%", top: "45.8%", width: "60%", height: "50%" },
  back: { left: "20%", top: "45.8%", width: "60%", height: "50%" },
};

const MUG_AREAS: Record<string, AreaRect> = {
  front: { left: "22%", top: "28%", width: "50%", height: "55%" },
};

/** Canvas and posters print edge to edge: the box is the whole face. */
const CANVAS_AREAS: Record<OrientationType, AreaRect> = {
  vertical: { left: "14%", top: "11.7%", width: "72%", height: "76.7%" },
  horizontal: { left: "6.7%", top: "11%", width: "86.7%", height: "78%" },
  square: { left: "10%", top: "10%", width: "80%", height: "80%" },
};

/** Socks (496): each leg prints a 1417x4252 tube. */
const SOCKS_AREAS: Record<string, AreaRect> = {
  left_leg: { left: "14%", top: "15%", width: "28%", height: "70%" },
  right_leg: { left: "58%", top: "15%", width: "28%", height: "70%" },
};

/** Pillow (229): the square front face. */
const PILLOW_AREAS: Record<string, AreaRect> = {
  front: { left: "12%", top: "18.3%", width: "76%", height: "63.3%" },
};

/** Spiral journal (475): the 1512x2409 cover, right of the binding. */
const NOTEBOOK_AREAS: Record<string, AreaRect> = {
  front: { left: "22%", top: "8.3%", width: "62%", height: "82.5%" },
};

const PRINT_AREAS: Record<
  Exclude<CategoryType, "canvas" | "poster">,
  Record<string, AreaRect>
> = {
  apparel: APPAREL_AREAS,
  tote: TOTE_AREAS,
  mug: MUG_AREAS,
  pillow: PILLOW_AREAS,
  socks: SOCKS_AREAS,
  notebook: NOTEBOOK_AREAS,
};

interface AreaOptionsI {
  blueprintId?: number;
  /** Canvas/poster frame orientation */
  orientation?: OrientationType;
}

/**
 * Get the print area rectangle for a given category and position
 */
export function getAreaRect(
  category: CategoryType,
  position: string,
  { blueprintId, orientation }: AreaOptionsI = {},
): AreaRect {
  if (category === "canvas" || category === "poster") {
    return CANVAS_AREAS[orientation ?? "vertical"];
  }
  const blueprintArea = blueprintId !== undefined
    ? BLUEPRINT_AREAS[blueprintId]?.[position]
    : undefined;
  if (blueprintArea) return blueprintArea;
  const areas = PRINT_AREAS[category] ?? APPAREL_AREAS;
  return areas[position] ?? areas.front ?? Object.values(areas)[0];
}
