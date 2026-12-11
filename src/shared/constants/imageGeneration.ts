/**
 * How long /api/generate-image waits for the model before it refunds the coin
 * and answers 504. The client timeout and the acceptance timeout mock are
 * derived from it, so the three cannot drift apart. Keep it under the route's
 * 120 s maxDuration minus the client margin.
 */
export const GENERATION_DEADLINE_MS = 100_000;
