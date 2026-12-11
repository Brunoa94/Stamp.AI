/**
 * Product Silhouette SVG Configuration
 *
 * Contains SVG path data and viewBox settings for each product category.
 * Separated from the component for maintainability.
 */

export type CategoryType =
  | "apparel"
  | "tote"
  | "mug"
  | "poster"
  | "pillow"
  | "canvas"
  | "socks"
  | "notebook";
export type OrientationType = "vertical" | "horizontal" | "square";

interface SvgPathConfig {
  d: string;
  fill?: boolean;
  strokeWidth?: number;
  strokeLinejoin?: "round" | "miter" | "bevel";
  transform?: string;
}

interface SvgRectConfig {
  x: number;
  y: number;
  width: number;
  height: number;
  fill?: boolean;
  strokeWidth?: number;
  strokeDasharray?: string;
}

interface SvgEllipseConfig {
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  fill?: boolean;
  strokeWidth?: number;
}

interface SvgLineConfig {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  strokeWidth?: number;
}

export interface SilhouetteConfig {
  viewBox: string;
  paths?: SvgPathConfig[];
  rects?: SvgRectConfig[];
  ellipses?: SvgEllipseConfig[];
  lines?: SvgLineConfig[];
}

export const SILHOUETTE_CONFIGS: Record<string, SilhouetteConfig> = {
  apparel: {
    viewBox: "0 0 100 120",
    paths: [
      {
        d: "M35 10 L20 18 L4 34 L14 46 L22 40 L22 112 L78 112 L78 40 L86 46 L96 34 L80 18 L65 10 C62 16, 55 19, 50 19 C45 19, 38 16, 35 10 Z",
        fill: true,
        strokeWidth: 1.5,
        strokeLinejoin: "round",
      },
      {
        d: "M35 10 C38 16, 45 19, 50 19 C55 19, 62 16, 65 10",
        fill: false,
        strokeWidth: 1.5,
      },
    ],
  },
  "apparel-back": {
    viewBox: "0 0 100 120",
    paths: [
      {
        // Same tee body as the front view, but with the shallow back
        // neckline instead of the front collar drop.
        d: "M35 10 L20 18 L4 34 L14 46 L22 40 L22 112 L78 112 L78 40 L86 46 L96 34 L80 18 L65 10 C62 13, 55 14.5, 50 14.5 C45 14.5, 38 13, 35 10 Z",
        fill: true,
        strokeWidth: 1.5,
        strokeLinejoin: "round",
      },
      {
        d: "M35 10 C38 13, 45 14.5, 50 14.5 C55 14.5, 62 13, 65 10",
        fill: false,
        strokeWidth: 1.5,
      },
    ],
    rects: [
      // Small label tag under the back collar
      {
        x: 46,
        y: 17,
        width: 8,
        height: 5,
        fill: false,
        strokeWidth: 0.75,
      },
    ],
  },
  tote: {
    viewBox: "0 0 100 120",
    paths: [
      {
        d: "M32 55 C32 -10, 68 -10, 68 55",
        fill: false,
        strokeWidth: 2.5,
      },
    ],
    rects: [
      {
        // Square front face, as on the real tote mockup
        x: 20,
        y: 55,
        width: 60,
        height: 60,
        fill: true,
        strokeWidth: 1.5,
      },
    ],
  },
  mug: {
    viewBox: "0 0 100 120",
    paths: [
      {
        d: "M20 25 L20 95 Q20 105, 30 105 L60 105 Q70 105, 70 95 L70 25 Z",
        fill: true,
        strokeWidth: 1.5,
      },
      {
        d: "M70 40 Q90 40, 90 60 Q90 80, 70 80",
        fill: false,
        strokeWidth: 2.5,
      },
    ],
    ellipses: [
      {
        cx: 45,
        cy: 25,
        rx: 25,
        ry: 6,
        fill: true,
        strokeWidth: 1.5,
      },
    ],
  },
  "canvas-vertical": {
    viewBox: "0 0 100 120",
    rects: [
      {
        x: 14,
        y: 14,
        width: 72,
        height: 92,
        fill: true,
        strokeWidth: 1.5,
      },
      {
        x: 18,
        y: 18,
        width: 64,
        height: 84,
        fill: false,
        strokeWidth: 0.5,
        strokeDasharray: "2,2",
      },
    ],
  },
  "canvas-horizontal": {
    viewBox: "0 0 120 100",
    rects: [
      {
        x: 8,
        y: 11,
        width: 104,
        height: 78,
        fill: true,
        strokeWidth: 1.5,
      },
      {
        x: 12,
        y: 15,
        width: 96,
        height: 70,
        fill: false,
        strokeWidth: 0.5,
        strokeDasharray: "2,2",
      },
    ],
  },
  "canvas-square": {
    viewBox: "0 0 100 100",
    rects: [
      {
        x: 10,
        y: 10,
        width: 80,
        height: 80,
        fill: true,
        strokeWidth: 1.5,
      },
      {
        x: 14,
        y: 14,
        width: 72,
        height: 72,
        fill: false,
        strokeWidth: 0.5,
        strokeDasharray: "2,2",
      },
    ],
  },
  notebook: {
    viewBox: "0 0 100 120",
    rects: [
      {
        x: 22,
        y: 10,
        width: 62,
        height: 99,
        fill: true,
        strokeWidth: 1.5,
      },
    ],
    lines: [
      // Spiral binding on the left edge
      { x1: 26, y1: 10, x2: 26, y2: 109, strokeWidth: 0.75 },
    ],
  },
  socks: {
    viewBox: "0 0 100 120",
    paths: [
      {
        // Left and right sock laid flat, cuff up, as on the real mockup
        d: "M14 18 L42 18 L42 94 Q42 102, 34 102 L22 102 Q14 102, 14 94 Z",
        fill: true,
        strokeWidth: 1.5,
        strokeLinejoin: "round",
      },
      {
        d: "M58 18 L86 18 L86 94 Q86 102, 78 102 L66 102 Q58 102, 58 94 Z",
        fill: true,
        strokeWidth: 1.5,
        strokeLinejoin: "round",
      },
    ],
    lines: [
      // Cuff bands
      { x1: 14, y1: 26, x2: 42, y2: 26, strokeWidth: 0.75 },
      { x1: 58, y1: 26, x2: 86, y2: 26, strokeWidth: 0.75 },
    ],
  },
  pillow: {
    viewBox: "0 0 100 100",
    paths: [
      {
        // Square pillow with rounded corners and puffy edges
        d: "M17 12 Q12 12, 12 17 L12 83 Q12 88, 17 88 L83 88 Q88 88, 88 83 L88 17 Q88 12, 83 12 Z",
        fill: true,
        strokeWidth: 1.5,
        strokeLinejoin: "round",
      },
      {
        // Top puffy edge curve
        d: "M17 12 Q50 6, 83 12",
        fill: false,
        strokeWidth: 1,
      },
      {
        // Bottom puffy edge curve
        d: "M17 88 Q50 94, 83 88",
        fill: false,
        strokeWidth: 1,
      },
      {
        // Left puffy edge curve
        d: "M12 17 Q7 50, 12 83",
        fill: false,
        strokeWidth: 1,
      },
      {
        // Right puffy edge curve
        d: "M88 17 Q93 50, 88 83",
        fill: false,
        strokeWidth: 1,
      },
    ],
  },
};

/**
 * Get the silhouette config key based on category, orientation and print
 * position. Positions with a dedicated view (e.g. `apparel-back`) get it;
 * everything else falls back to the category's default silhouette.
 */
export function getSilhouetteKey(
  category: CategoryType,
  orientation?: OrientationType,
  position?: string
): string {
  if (category === "canvas" || category === "poster") {
    return `canvas-${orientation || "vertical"}`;
  }
  if (position) {
    const positionKey = `${category}-${position}`;
    if (positionKey in SILHOUETTE_CONFIGS) {
      return positionKey;
    }
  }
  return category;
}
