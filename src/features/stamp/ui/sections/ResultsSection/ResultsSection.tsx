"use client";

import { memo, useEffect } from "react";
import { useTranslations } from "next-intl";
import { useStampNavigationActions } from "../../../lib/hooks/useStampNavigation";
import {
  useStampSelectedImage,
  useStampGeneration,
} from "../../../lib/hooks/useStampSelectors";
import { useLoadCachedImages } from "../../../lib/hooks/useLoadCachedImages";
import { useStampRefine } from "../../../lib/hooks/useStampRefine";
import { useUser } from "@/shared/queries/authQueries";
import { isRegisteredUser } from "@/shared/helpers/authIdentity";
import { ResultsImage } from "./ResultsImage";
import { ResultsActions } from "./ResultsActions";
import { ResultsGallery } from "./ResultsGallery";
import { RefinePanel } from "./RefinePanel";
import { StampStepTitle } from "../../components/StampStepTitle";
import { StampTitleAccent } from "../../components/StampTitleAccent";

/**
 * ResultsSection
 *
 * Step 4: Display generated results
 * Protocol 04 / Output
 *
 * Shows the currently selected image, the refine panel and a gallery of
 * previously generated images (cached in localStorage with 24h TTL).
 * A refinement loads in place; the other controls are locked meanwhile.
 */

function ResultsSectionComponent() {
  const t = useTranslations("stamp.results");
  const { nextStep, goToStep } = useStampNavigationActions();
  const { selectedImageUrl, setSelectedImageUrl, setEnhancedPrompt } =
    useStampSelectedImage();
  const { generatedResults } = useStampGeneration();
  const { data: user } = useUser();
  const { refine, isRefining, errorMessage: refineErrorMessage } = useStampRefine();
  const canProceedToProduct = Boolean(selectedImageUrl);
  const selectedResult = generatedResults.find(
    (result) => result.imageUrl === selectedImageUrl,
  );
  // Guests cannot generate; a skipped-upload stand-in is not a design to refine.
  const canRefine =
    isRegisteredUser(user) && Boolean(selectedResult) && !selectedResult?.isUploadedOriginal;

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
      <div className="max-w-5xl w-full my-auto pb-56 md:pb-0">
        <StampStepTitle>
          {t.rich("title", {
            accent: (chunks) => <StampTitleAccent>{chunks}</StampTitleAccent>,
          })}
        </StampStepTitle>
        {/* Only a real result: a stand-in image would be announced as the visitor's design */}
        {/* The refine panel sits beside the design on desktop, under it on mobile and tablet */}
        <div className="mb-6 flex flex-col items-center gap-4 lg:flex-row lg:items-stretch lg:justify-center">
          {selectedImageUrl && (
            <ResultsImage imageUrl={selectedImageUrl} isRefining={isRefining} />
          )}
          {canRefine && selectedImageUrl && (
            <RefinePanel
              sourceImageUrl={selectedImageUrl}
              isRefining={isRefining}
              errorMessage={refineErrorMessage}
              onRefine={refine}
            />
          )}
        </div>
        <ResultsGallery
          results={generatedResults}
          selectedImageUrl={selectedImageUrl}
          onSelectImage={handleSelectImage}
          disabled={isRefining}
        />
        <ResultsActions
          canProceed={canProceedToProduct}
          onUseProtocol={handleUseProtocol}
          onReSynthesize={handleReSynthesize}
          disabled={isRefining}
        />
      </div>
    </section>
  );
}

export const ResultsSection = memo(ResultsSectionComponent);
