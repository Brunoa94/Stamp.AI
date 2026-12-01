"use client";

/**
 * ProcessStickyCarousel
 *
 * Brevo-style scroll-driven sticky carousel that cycles through process steps.
 * The matching flow-demo screen on the left slides up/down, text on the right crossfades.
 * Below lg each step is one card (screen and text): on tablets the cards slide
 * up, on phones they slide in sideways.
 */

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { useReducedMotion } from "@/shared/hooks/useReducedMotion";
import { HOME_PROCESS_STEPS } from "../../../lib/constants/homepageContent";
import { HomeSectionHeader } from "../../components/HomeSectionHeader";
import { ProcessDesktopPreview } from "./ProcessDesktopPreview";
import { ProcessStepCard } from "./ProcessStepCard";
import { ProcessDesktopText } from "./ProcessDesktopText";
import {
  computeDesktopImageAnimation,
  computeMobileCardAnimation,
  computeMobileSlideAnimation,
  computeDesktopTextAnimation,
} from "../../../lib/helpers/processAnimationHelpers";

// Height per step in vh units (controls scroll speed per step)
const STEP_HEIGHT_VH = 100;

export function ProcessStickyCarousel() {
  const t = useTranslations("home.process");
  const prefersReducedMotion = useReducedMotion();
  const containerRef = useRef<HTMLDivElement>(null);
  const [activeStepIndex, setActiveStepIndex] = useState(0);
  const [stepProgress, setStepProgress] = useState(0);

  const totalSteps = HOME_PROCESS_STEPS.length;

  useEffect(() => {
    let rafId: number | null = null;

    const handleScroll = () => {
      if (rafId) return;

      rafId = requestAnimationFrame(() => {
        rafId = null;
        if (!containerRef.current) return;

        const rect = containerRef.current.getBoundingClientRect();
        const viewportHeight = window.innerHeight;
        const scrollableDistance = rect.height - viewportHeight;
        const scrolledIntoSection = -rect.top;

        const overallProgress = Math.max(
          0,
          Math.min(1, scrolledIntoSection / scrollableDistance),
        );

        const stepFloat = overallProgress * totalSteps;
        const currentStep = Math.min(Math.floor(stepFloat), totalSteps - 1);
        const progressWithinStep = stepFloat - currentStep;

        setActiveStepIndex(currentStep);
        setStepProgress(progressWithinStep);
      });
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();

    return () => {
      window.removeEventListener("scroll", handleScroll);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [totalSteps]);

  const totalHeight = `${totalSteps * STEP_HEIGHT_VH}vh`;

  return (
    <div
      ref={containerRef}
      className="relative"
      style={{ height: totalHeight }}
    >
      {/* Sticky container */}
      <div className="sticky top-0 h-screen flex flex-col">
        {/* Section header - stays at top */}
        <div className="px-4 pt-header-offset pb-4 sm:px-6 lg:px-12 lg:pb-6">
          <div className="mx-auto max-w-screen-2xl">
            <HomeSectionHeader
              title={t("title")}
              accent={t("accent")}
              label={t("label")}
            />
          </div>
        </div>

        {/* Content - centred in the space under the section header; clipped on desktop so
            the screen sliding out doesn't pass over the header */}
        <div className="flex min-h-0 flex-1 items-center lg:overflow-hidden">
          <div className="mx-auto flex w-full max-w-screen-2xl flex-col items-center justify-center gap-10 px-4 sm:px-6 lg:flex-row lg:gap-16 lg:px-12 xl:gap-24">
            {/* Left side - Desktop flow-demo screen with slide animation */}
            <div className="hidden lg:flex items-center relative w-125 xl:w-150 h-125 xl:h-150 flex-[0.5]">
              {HOME_PROCESS_STEPS.map((step, index) => {
                const animation = computeDesktopImageAnimation(
                  index,
                  activeStepIndex,
                  stepProgress,
                );
                return (
                  <ProcessDesktopPreview
                    key={step.id}
                    step={step}
                    label={t(`steps.${step.id}.description`)}
                    translateY={animation.translateY}
                    opacity={animation.opacity}
                    zIndex={animation.zIndex}
                  />
                );
              })}
            </div>

            {/* Right side - Text content with crossfade */}
            <div className="w-full flex-[0.5] max-w-2xl">
              {/* Below lg: combined flow-demo screen and text, sliding in from
                  the right on phones and up on tablets. With reduced motion the
                  active card simply replaces the previous one. */}
              <div className="relative h-124 sm:h-136 short:h-88 lg:hidden">
                {HOME_PROCESS_STEPS.map((step, index) => {
                  const slide = computeMobileSlideAnimation(
                    index,
                    activeStepIndex,
                    stepProgress,
                  );
                  const card = computeMobileCardAnimation(
                    index,
                    activeStepIndex,
                    stepProgress,
                  );
                  if (!slide.isVisible) return null;

                  const still = { transform: "none", opacity: slide.isActive ? 1 : 0 };

                  return (
                    <ProcessStepCard
                      key={step.id}
                      step={step}
                      badge={t("stepBadge", { number: step.number })}
                      title={t(`steps.${step.id}.title`)}
                      description={t(`steps.${step.id}.description`)}
                      phone={
                        prefersReducedMotion
                          ? still
                          : {
                              transform: `translateX(${slide.translateXPercent}%) scale(${slide.scale})`,
                              opacity: slide.opacity,
                            }
                      }
                      tablet={
                        prefersReducedMotion
                          ? still
                          : {
                              transform: `translateY(${card.translateY}px) scale(${card.scale})`,
                              opacity: card.opacity,
                            }
                      }
                      isActive={slide.isActive}
                    />
                  );
                })}
              </div>

              {/* Desktop: Text content - slide up/down with fade */}
              <div className="hidden lg:block relative h-112 overflow-visible">
                {HOME_PROCESS_STEPS.map((step, index) => {
                  const animation = computeDesktopTextAnimation(
                    index,
                    activeStepIndex,
                    stepProgress,
                  );
                  if (!animation.isVisible) return null;

                  return (
                    <ProcessDesktopText
                      key={step.id}
                      badge={t("stepBadge", { number: step.number })}
                      title={t(`steps.${step.id}.title`)}
                      description={t(`steps.${step.id}.description`)}
                      translateY={animation.translateY}
                      opacity={animation.opacity}
                      isActive={animation.isActive}
                    />
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
