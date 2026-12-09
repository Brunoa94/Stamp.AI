"use client";

import { useId } from "react";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { Span } from "@/features/ui/span";
import { Button } from "@/features/ui/button";
import { stampCardVariants } from "../../../lib/variants/stampStudioVariants";

/**
 * RefineSideDisclosure
 *
 * The refine panel beside the design on desktop: a slim vertical
 * tab that slides the panel open sideways. The whole tab is the button. The
 * row's height comes from the image alone: the panel's fields scroll inside
 * an absolutely positioned layer, so they never stretch the row.
 * Closed, the panel stays mounted for the transition but is inert.
 */

interface PropsI {
  label: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: React.ReactNode;
}

export function RefineSideDisclosure({ label, open, onOpenChange, children }: PropsI) {
  const contentId = useId();

  return (
    <div className={cn(stampCardVariants(), "flex overflow-hidden")}>
      <Button
        type="button"
        variant="stamp-disclosure-side"
        onClick={() => onOpenChange(!open)}
        aria-expanded={open}
        aria-controls={contentId}
      >
        <ChevronRight
          aria-hidden="true"
          className={cn(
            "absolute top-4 left-1/2 h-4 w-4 -translate-x-1/2 text-(--color-stamp-taupe) transition-transform duration-300 motion-reduce:transition-none",
            open && "rotate-180",
          )}
        />
        <Span variant="label" className="rotate-180 text-center text-(--color-stamp-taupe) [writing-mode:vertical-rl]">
          {label}
        </Span>
      </Button>
      <div
        id={contentId}
        inert={!open}
        className={cn(
          "relative overflow-hidden transition-[width] duration-300 ease-out motion-reduce:transition-none",
          open ? "w-96 xl:w-md" : "w-0",
        )}
      >
        <div className="absolute inset-y-0 left-0 w-96 space-y-4 overflow-y-auto border-l border-(--color-stamp-divider) p-6 xl:w-md">
          {children}
        </div>
      </div>
    </div>
  );
}
