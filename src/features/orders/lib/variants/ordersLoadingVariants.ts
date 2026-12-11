import { cva } from "class-variance-authority";

/** Shimmering placeholder block inside the orders loading skeleton. */
export const ordersSkeletonBlockVariants = cva(
  "rounded-lg bg-linear-to-r from-(--color-stamp-cream) via-(--color-stamp-divider) to-(--color-stamp-cream) bg-size-[200%_100%] animate-[archive-shimmer_1.5s_linear_infinite]",
);
