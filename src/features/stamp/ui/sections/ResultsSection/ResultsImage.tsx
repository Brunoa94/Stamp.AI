import Image from "next/image";
import { useTranslations } from "next-intl";
import { LoaderCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { Span } from "@/features/ui/span";
import { stampCardVariants } from "../../../lib/variants/stampStudioVariants";

/**
 * ResultsImage
 *
 * The generated design in a white stamp-frame card, the photo rounded inside.
 * While a refinement runs, the source design stays visible under a spinner.
 */

interface PropsI {
  imageUrl: string;
  isRefining: boolean;
}

export function ResultsImage({ imageUrl, isRefining }: PropsI) {
  const t = useTranslations("stamp.results");

  return (
    <div
      className={cn(
        stampCardVariants(),
        "aspect-square h-[45vh] md:h-[50vh] lg:h-[55vh] max-w-full shrink-0 p-2",
      )}
    >
      <div className="group relative h-full w-full overflow-hidden rounded-lg bg-(--color-stamp-cream)">
        <Image
          src={imageUrl}
          alt={t("imageAlt")}
          fill
          className="object-cover transition-transform duration-700 group-hover:scale-105"
          sizes="(max-width: 768px) 100vw, 672px"
        />
        {isRefining && (
          <div className="absolute inset-0 flex items-center justify-center bg-(--color-stamp-cream)/60">
            <LoaderCircle
              aria-hidden="true"
              className="h-10 w-10 animate-spin text-(--color-stamp-chocolate) motion-reduce:animate-none"
            />
            <Span role="status" className="sr-only">
              {t("refine.refining")}
            </Span>
          </div>
        )}
      </div>
    </div>
  );
}
