/**
 * Image Generation Constants
 *
 * Configuration for the Stamp AI image generation flow (Step 3).
 */

/**
 * Hard timeout for a single AI generation request. Must stay above the
 * route's 100 s generation deadline (or a finished, charged design shows as a
 * timeout) and under its 120 s maxDuration.
 */
export const IMAGE_GENERATION_TIMEOUT_MS = 110_000; // 110 seconds

/**
 * Art-style selection was removed from the UI; the generation API still
 * accepts a style, so we send a sensible default.
 */
export const DEFAULT_SYNTHESIS_STYLE = "editorial";

/** Longest prompt the generation route accepts. */
export const MAX_PROMPT_LENGTH = 500;
