"use client";

import { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Heading } from "@/features/ui/heading";
import { Paragraph } from "@/features/ui/paragraph";
import { stampCardVariants } from "../../../lib/variants/stampStudioVariants";

/**
 * CoinsOverlayShell
 *
 * Shared layout for the coins overlays: a frosted cream backdrop over the
 * form and a white rounded card with the icon badge, heading, description
 * and the variant's actions as children, stacked full width.
 */

interface PropsI {
  testId: string;
  icon: ReactNode;
  iconClassName: string;
  title: string;
  description: string;
  children?: ReactNode;
}

export function CoinsOverlayShell({
  testId,
  icon,
  iconClassName,
  title,
  description,
  children,
}: PropsI) {
  return (
    <div
      className="absolute inset-0 z-10 flex items-center justify-center"
      data-testid={testId}
    >
      <div className="absolute inset-0 bg-(--color-stamp-cream)/80 backdrop-blur-md" />
      <div
        className={cn(
          stampCardVariants(),
          "relative z-10 flex w-full max-w-lg flex-col items-center gap-5 p-6 text-center sm:p-8",
        )}
      >
        <div
          className={cn(
            "flex size-14 items-center justify-center rounded-2xl",
            iconClassName,
          )}
        >
          {icon}
        </div>
        <div className="space-y-1.5">
          <Heading
            as="h3"
            variant="cardCompact"
            className="text-(--color-stamp-chocolate)"
          >
            {title}
          </Heading>
          <Paragraph variant="xs" className="text-(--color-stamp-taupe)">
            {description}
          </Paragraph>
        </div>
        <div className="flex w-full flex-col gap-4">{children}</div>
      </div>
    </div>
  );
}
