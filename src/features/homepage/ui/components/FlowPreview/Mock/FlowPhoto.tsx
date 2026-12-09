import Image from "next/image";
import { cn } from "@/lib/utils";
import { FLOW_PHOTOS } from "@/features/homepage/lib/constants/flowPreview";
import type { FlowPhotoIdT } from "@/features/homepage/lib/types/flowPreview";

interface PropsI {
  photo: FlowPhotoIdT;
  /** Sizes and crops the photo (e.g. "size-full object-cover") */
  className?: string;
  /** Load right away instead of when scrolled near, to warm the cache */
  isEager?: boolean;
}

/**
 * FlowPhoto
 *
 * Decorative photo inside the flow demo (the sample dog, its design, the
 * tee before and after printing, catalog shots), served from the CDN at a
 * fixed size so each screen reuses the same file.
 */
export function FlowPhoto({ photo, className, isEager = false }: PropsI) {
  const { src, width, height } = FLOW_PHOTOS[photo];

  return (
    <Image
      src={src}
      alt=""
      aria-hidden="true"
      width={width}
      height={height}
      loading={isEager ? "eager" : "lazy"}
      className={cn("h-auto", className)}
    />
  );
}
