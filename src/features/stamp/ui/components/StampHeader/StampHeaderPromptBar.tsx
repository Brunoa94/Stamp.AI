"use client";

import type { MouseEvent } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { useStampFlowRun } from "@/features/stamp/lib/hooks/useStampSelectors";
import { ImagePlus } from "lucide-react";
import { Span } from "@/features/ui/span";
import { cn } from "@/lib/utils";
import {
  stampNavPromptBarVariants,
  stampNavPromptButtonVariants,
  stampNavPromptIconVariants,
} from "@/features/stamp/lib/variants/stampNavVariants";

interface PropsI {
  className?: string;
}

/**
 * StampHeaderPromptBar
 *
 * A search-style field in the header that opens the design studio. Where a
 * marketplace puts its search field, Stamp puts the start of a new design:
 * an upload tile, the "describe an idea" placeholder and "Stamp it!".
 * On the studio itself, where a link to the same page does nothing, it
 * starts the flow over instead.
 */
export function StampHeaderPromptBar({ className }: PropsI) {
  const t = useTranslations("stamp.header");
  const pathname = usePathname();
  const { restart } = useStampFlowRun();

  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (pathname !== "/stamp") return;
    event.preventDefault();
    restart();
    window.scrollTo({ top: 0 });
  };

  return (
    <Link
      href="/stamp"
      onClick={handleClick}
      aria-label={t("stampAria")}
      className={cn(stampNavPromptBarVariants(), className)}
    >
      <Span unstyled aria-hidden className={stampNavPromptIconVariants()}>
        <ImagePlus className="size-4" strokeWidth={2} />
      </Span>
      <Span unstyled className="truncate text-sm text-(--color-stamp-taupe)">
        {t("promptPlaceholder")}
      </Span>
      <Span
        unstyled
        aria-hidden
        className="-ml-2 h-4 w-0.5 shrink-0 rounded-full bg-(--color-stamp-gold) animate-flow-blink motion-reduce:animate-none md:-ml-2.5"
      />
      <Span unstyled aria-hidden className={stampNavPromptButtonVariants()}>
        {t("stamp")}
      </Span>
    </Link>
  );
}
