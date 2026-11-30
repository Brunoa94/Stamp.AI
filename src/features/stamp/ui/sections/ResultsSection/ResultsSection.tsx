"use client";

import { memo, useEffect } from "react";
import { useTranslations } from "next-intl";
import { useStampNavigationActions } from "../../../lib/hooks/useStampNavigation";
import {
  useStampSelectedImage,
  useStampGeneration,
} from "../../../lib/hooks/useStampSelectors";
import { useLoadCachedImages } from "../../../lib/hooks/useLoadCachedImages";
import { ResultsImage } from "./ResultsImage";
import { ResultsActions } from "./ResultsActions";
import { ResultsGallery } from "./ResultsGallery";
import { StampStepTitle } from "../../components/StampStepTitle";
import { StampTitleAccent } from "../../components/StampTitleAccent";

/**
 * ResultsSection
 *
 * Step 4: Display generated results
 * Protocol 04 / Output
 *
 * Shows the currently selected image and a gallery of previously
 * generated images (cached in localStorage with 24h TTL).
 */

function ResultsSectionComponent() {
  const t = useTranslations("stamp.results");
  const { nextStep, goToStep } = useStampNavigationActions();
  const { selectedImageUrl, setSelectedImageUrl, setEnhancedPrompt } =
    useStampSelectedImage();
  const { generatedResults } = useStampGeneration();
  const canProceedToProduct = Boolean(selectedImageUrl);

  // Load cached images from localStorage on mount
  useLoadCachedImages();

  // Auto-select first image if none selected and we have results
  useEffect(() => {
    if (!selectedImageUrl && generatedResults.length > 0) {
      const firstResult = generatedResults[0];
      setSelectedImageUrl(firstResult.imageUrl);
      setEnhancedPrompt(firstResult.enhancedPrompt);
    }
  }, [
    selectedImageUrl,
    generatedResults,
    setSelectedImageUrl,
    setEnhancedPrompt,
  ]);

  const handleUseProtocol = () => {
    nextStep();
  };

  const handleReSynthesize = () => {
    goToStep(2);
  };

  const handleSelectImage = (imageUrl: string, enhancedPrompt: string) => {
    setSelectedImageUrl(imageUrl);
    setEnhancedPrompt(enhancedPrompt);
  };

  return (
    <section
      id="step-4"
      className="h-full overflow-y-auto flex flex-col items-center p-6 md:p-10 md:pt-16 lg:p-16 lg:pt-16 xl:p-24 xl:pt-24 bg-(--color-stamp-off-white) md:bg-transparent border-b border-(--color-stamp-divider)"
    >
      {/* my-auto (not justify-center) so tall content scrolls instead of clipping at the top;
          pb-56 keeps the result clear of the mobile footer's two actions and back button */}
      <div className="max-w-3xl w-full my-auto pb-56 md:pb-0">
        <StampStepTitle>
          {t.rich("title", {
            accent: (chunks) => <StampTitleAccent>{chunks}</StampTitleAccent>,
          })}
        </StampStepTitle>
        {/* Only a real result: a stand-in image would be announced as the visitor's design */}
        {selectedImageUrl && <ResultsImage imageUrl={selectedImageUrl} />}
        <ResultsGallery
          results={generatedResults}
          selectedImageUrl={selectedImageUrl}
          onSelectImage={handleSelectImage}
        />
        <ResultsActions
          canProceed={canProceedToProduct}
          onUseProtocol={handleUseProtocol}
          onReSynthesize={handleReSynthesize}
        />
      </div>
    </section>
  );
}

export const ResultsSection = memo(ResultsSectionComponent);
