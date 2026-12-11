import { staticAssetUrl } from "@/shared/helpers/staticAssetUrl";
import type {
  FlowPhotoAssetT,
  FlowPhotoIdT,
  FlowPrintSizeType,
  FlowProductT,
  FlowStepIdType,
  FlowStepType,
} from "@/features/homepage/lib/types/flowPreview";

/** One timeline tick; every duration below is counted in ticks */
export const FLOW_TICK_MS = 35;

export const FLOW_STEPS: readonly FlowStepType[] = [
  { id: "upload", number: "01", baseTicks: 80 },
  { id: "describe", number: "02", baseTicks: 30 },
  { id: "process", number: "03", baseTicks: 56 },
  { id: "results", number: "04", baseTicks: 70 },
  { id: "product", number: "05", baseTicks: 70 },
  { id: "customize", number: "06", baseTicks: 90 },
  { id: "creation", number: "07", baseTicks: 56 },
  { id: "final", number: "08", baseTicks: 90 },
];

/** Tick marks inside a step where the scripted "user" acts */
export const FLOW_CUES = {
  dragFrom: 6,
  uploadAt: 22,
  uploadDoneAt: 42,
  uploadToastTo: 74,
  progressTicks: 50,
  useHighlightAt: 45,
  teeSelectAt: 25,
  sizeUpFrom: 20,
  sizeUpTo: 50,
  rotateAt: 60,
  bagAt: 40,
} as const;

export const FLOW_PROMPT_MAX_CHARS = 500;

/** Print size presets; the scripted user bumps the print to the second one */
export const FLOW_PRINT_SIZES: readonly FlowPrintSizeType[] = [
  { pct: 100, knobPct: 50 },
  { pct: 120, knobPct: 64 },
];

export const FLOW_ROTATIONS_DEG = [0, 90, 180, 270] as const;

/** Garment colors offered in the customize step; the first is selected */
export const FLOW_SWATCHES = ["White", "Black"] as const;

export const FLOW_PRODUCTS: readonly FlowProductT[] = [
  { id: "kidsTee", photo: "teeBlank" },
  { id: "hoodie", photo: "hoodie" },
  { id: "tote", photo: "tote" },
  { id: "mug", photo: "mug" },
];

/** Carousel dots under the final mockup; the first is current */
export const FLOW_MOCKUP_DOTS = [0, 1, 2, 3] as const;

const FLOW_PHOTO_DIR = "/home/flow-preview";

/**
 * Real photos the demo plays with: a customer's dog, the design generated from
 * it, and the kids tee before and after printing, plus catalog shots for the
 * product grid (static-assets CDN). Width and height set the rendered size
 * (and so the srcset), so every screen requests the same file.
 */
export const FLOW_PHOTOS: Record<FlowPhotoIdT, FlowPhotoAssetT> = {
  dogPhoto: { src: staticAssetUrl(`${FLOW_PHOTO_DIR}/dog-photo.webp`), width: 360, height: 603 },
  dogDesign: { src: staticAssetUrl(`${FLOW_PHOTO_DIR}/dog-design.webp`), width: 480, height: 480 },
  dogPrint: { src: staticAssetUrl(`${FLOW_PHOTO_DIR}/dog-print.webp`), width: 172, height: 212 },
  teeBlank: { src: staticAssetUrl(`${FLOW_PHOTO_DIR}/kid-tee-blank.webp`), width: 480, height: 480 },
  teePrinted: { src: staticAssetUrl(`${FLOW_PHOTO_DIR}/kid-tee-printed.webp`), width: 480, height: 480 },
  hoodie: { src: staticAssetUrl("/products-images/hoodie/hoodie-c-mockup-front.webp"), width: 240, height: 240 },
  tote: { src: staticAssetUrl("/products-images/tote/tote-g-mockup-front.webp"), width: 240, height: 240 },
  mug: { src: staticAssetUrl("/products-images/mug/mug-a-mockup-front.webp"), width: 240, height: 240 },
};

export const FLOW_PHOTO_IDS = Object.keys(FLOW_PHOTOS) as FlowPhotoIdT[];

/**
 * The demo screen shown, in its starting state, for each "The Process" step
 * (keyed by HOME_PROCESS_STEPS id)
 */
export const PROCESS_STEP_FLOW_STEP_IDS: Record<string, FlowStepIdType> = {
  "step-upload": "upload",
  "step-describe": "describe",
  "step-results": "results",
  "step-product": "product",
  "step-customize": "customize",
  "step-create": "final",
};
