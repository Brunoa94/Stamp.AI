"use client";

import { useState, useCallback, ChangeEvent, memo } from "react";
import { useTranslations } from "next-intl";
import { useStampImageGeneration } from "../../../lib/hooks/useStampImageGeneration";
import { useUser } from "@/shared/queries/authQueries";
import { isRegisteredUser } from "@/shared/helpers/authIdentity";
import { useUserCoins } from "@/shared/queries/coinsQueries";
import { useMediaQuery } from "@/shared/hooks/useMediaQuery";
import { SynthesisVisual } from "./SynthesisVisual";
import { SynthesisForm } from "./SynthesisForm";
import { SynthesisIntro } from "./SynthesisIntro";
import { SynthesisCoinsOverlays } from "./SynthesisCoinsOverlays";
import { getCoinsOverlayState } from "../../../lib/helpers/coinsOverlayState";
import { MAX_PROMPT_LENGTH } from "../../../lib/constants/imageGeneration";
import { cn } from "@/lib/utils";
import { AnalyticsService } from "@/shared/services/analyticsService";
import { mapGenerateStartEvent } from "@/features/analytics/lib/mappers/stampFlowMappers";
import { NO_FILTER_ID } from "./NoFilterCard";

/**
 * SynthesisSection
 *
 * Step 2: Descriptive synthesis and configuration
 * Protocol 02 / Logic
 *
 * Coins Integration:
 * - Checks authentication state
 * - Checks coins balance
 * - Shows overlay if not authenticated or no coins
 */


function SynthesisSectionComponent() {
  const { handleGenerate: generateImage, isGenerating } =
    useStampImageGeneration();
  const tSuggestions = useTranslations("stamp.suggestions");
  const isMdUp = useMediaQuery("(min-width: 768px)", true);

  // Auth and coins state
  const { data: user, isLoading: isAuthLoading } = useUser();
  const {
    data: coinsData,
    isLoading: isCoinsLoading,
    isError: isCoinsError,
    refetch: refetchCoins,
  } = useUserCoins();

  const isAuthenticated = isRegisteredUser(user);
  const coins = coinsData?.coins ?? 0;
  const hasCoins = coins > 0;

  const [prompt, setPrompt] = useState("");
  const [preservation, setPreservation] = useState(50);
  const [removeBackground, setRemoveBackground] = useState(true);
  const [selectedSuggestionId, setSelectedSuggestionId] = useState<
    string | null
  >(null);

  const handlePromptChange = useCallback(
    (e: ChangeEvent<HTMLTextAreaElement>) => {
      const value = e.target.value;
      if (value.length <= MAX_PROMPT_LENGTH) {
        setPrompt(value);
      }
    },
    [],
  );

  const handleSelectSuggestion = useCallback((id: string) => {
    setSelectedSuggestionId(id);
  }, []);

  const handleGenerate = useCallback(async () => {
    // Build the final prompt by combining user input with filter guidance
    let finalPrompt = prompt;
    if (selectedSuggestionId && selectedSuggestionId !== NO_FILTER_ID) {
      // Get the suggestion's prompt guidance from translations
      const filterGuidance = tSuggestions(`${selectedSuggestionId}.prompt`);
      // Combine: user prompt + filter guidance
      finalPrompt = `${prompt.trim()} [Style: ${tSuggestions(`${selectedSuggestionId}.label`)} - ${filterGuidance}]`;
    }

    AnalyticsService.track(
      "stamp_generate_start",
      mapGenerateStartEvent({ promptLength: finalPrompt.length, preservation }),
    );

    await generateImage({
      prompt: finalPrompt,
      preservation,
      removeBackground,
    });
  }, [
    generateImage,
    prompt,
    preservation,
    removeBackground,
    selectedSuggestionId,
    tSuggestions,
  ]);

  // Coins, title and prompt: top of the filter picker on mobile, top of the form on md+
  const intro = (
    <SynthesisIntro
      showCoins={isAuthenticated && !isCoinsError}
      prompt={prompt}
      maxPromptLength={MAX_PROMPT_LENGTH}
      onPromptChange={handlePromptChange}
    />
  );

  const coinsState = {
    isAuthenticated,
    isAuthLoading,
    hasCoins,
    isCoinsLoading,
    isCoinsError,
  };
  const overlays = (
    <SynthesisCoinsOverlays
      {...coinsState}
      onRetryCoins={() => {
        void refetchCoins();
      }}
    />
  );
  const { hasOverlay } = getCoinsOverlayState(coinsState);

  return (
    <section
      id="step-2"
      className="h-full overflow-y-auto grid grid-cols-1 md:grid-cols-2 border-b border-(--color-stamp-divider) pb-24 md:pb-0"
    >
      <SynthesisVisual
        selectedId={selectedSuggestionId}
        header={
          isMdUp ? null : (
            // The overlays cover the title and prompt; min-h-96 fits the overlay card
            <div className={cn("relative", hasOverlay && "min-h-96")}>
              {intro}
              {overlays}
            </div>
          )
        }
        onSelectSuggestion={handleSelectSuggestion}
      />
      <SynthesisForm
        intro={isMdUp ? intro : null}
        overlays={isMdUp ? overlays : null}
        prompt={prompt}
        preservation={preservation}
        removeBackground={removeBackground}
        isGenerating={isGenerating}
        isAuthenticated={isAuthenticated}
        isAuthLoading={isAuthLoading}
        hasCoins={hasCoins}
        isCoinsLoading={isCoinsLoading}
        isCoinsError={isCoinsError}
        onPreservationChange={setPreservation}
        onRemoveBackgroundChange={setRemoveBackground}
        onGenerate={handleGenerate}
      />
    </section>
  );
}

export const SynthesisSection = memo(SynthesisSectionComponent);
