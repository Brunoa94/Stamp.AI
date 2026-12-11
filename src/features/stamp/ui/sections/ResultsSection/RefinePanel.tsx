"use client";

import { ChangeEvent, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { useMediaQuery } from "@/shared/hooks/useMediaQuery";
import { Disclosure } from "../../components/Disclosure/Disclosure";
import { PromptInput } from "../../components/PromptInput";
import { PreservationSlider } from "../../components/PreservationSlider";
import { RemoveBackgroundField } from "../../components/RemoveBackgroundField";
import { MAX_PROMPT_LENGTH } from "../../../lib/constants/imageGeneration";
import { RefineErrorMessage } from "./RefineErrorMessage";
import { RefineSubmitButton } from "./RefineSubmitButton";
import { RefineSideDisclosure } from "./RefineSideDisclosure";

/**
 * RefinePanel
 *
 * Collapsed panel beside the selected design on step 4. The user types what
 * to change and the selected design (not the original photo) is sent as the
 * reference. Same controls as step 2. On desktop it slides open sideways
 * next to the image; on mobile and tablet there is no room beside it, so it
 * opens downward under the image, with its own submit button because both
 * step-4 footer slots are taken on mobile.
 */

interface RefineInputI {
  sourceImageUrl: string;
  prompt: string;
  preservation: number;
  removeBackground: boolean;
}

interface PropsI {
  sourceImageUrl: string;
  isRefining: boolean;
  errorMessage: string | null;
  /** Resolves true when the refined design was added. */
  onRefine: (input: RefineInputI) => Promise<boolean>;
}

export function RefinePanel({ sourceImageUrl, isRefining, errorMessage, onRefine }: PropsI) {
  const t = useTranslations("stamp.results.refine");
  const isLgUp = useMediaQuery("(min-width: 1024px)", true);
  const panelRef = useRef<HTMLDivElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [prompt, setPrompt] = useState("");
  const [preservation, setPreservation] = useState(50);
  const [removeBackground, setRemoveBackground] = useState(true);

  const handleOpenChange = (open: boolean) => {
    setIsOpen(open);
    if (open && !isLgUp) {
      // Below desktop the panel opens below the fold; bring it into view once rendered.
      requestAnimationFrame(() => panelRef.current?.scrollIntoView({ block: "nearest" }));
    }
  };

  const handlePromptChange = (e: ChangeEvent<HTMLTextAreaElement>) => {
    setPrompt(e.target.value.slice(0, MAX_PROMPT_LENGTH));
  };

  const handleSubmit = async () => {
    // The design is pinned at click; the gallery is locked while this runs.
    const refined = await onRefine({ sourceImageUrl, prompt, preservation, removeBackground });
    // Done: close so the new design is in full view. On failure the panel
    // stays open with the error and the prompt kept.
    if (refined) {
      setPrompt("");
      setIsOpen(false);
    }
  };

  const fields = (
    <>
      <PromptInput
        id="refine-prompt"
        label={t("promptLabel")}
        placeholder={t("promptPlaceholder")}
        ariaLabel={t("promptAria")}
        value={prompt}
        onChange={handlePromptChange}
        maxLength={MAX_PROMPT_LENGTH}
        disabled={isRefining}
      />
      <PreservationSlider
        id="refine-preservation"
        value={preservation}
        onChange={setPreservation}
        disabled={isRefining}
      />
      <RemoveBackgroundField
        id="refine-remove-background"
        checked={removeBackground}
        onCheckedChange={setRemoveBackground}
        disabled={isRefining}
      />
      <RefineErrorMessage message={errorMessage} />
      <RefineSubmitButton
        isRefining={isRefining}
        isPromptEmpty={!prompt.trim()}
        onSubmit={handleSubmit}
      />
    </>
  );

  return (
    <div
      ref={panelRef}
      className="mx-auto w-full max-w-[min(100%,45vh)] md:max-w-[min(100%,50vh)] lg:mx-0 lg:flex lg:w-auto lg:max-w-none"
    >
      {isLgUp ? (
        <RefineSideDisclosure label={t("trigger")} open={isOpen} onOpenChange={handleOpenChange}>
          {fields}
        </RefineSideDisclosure>
      ) : (
        <Disclosure
          label={t("trigger")}
          open={isOpen}
          onOpenChange={handleOpenChange}
          contentClassName="space-y-4"
        >
          {fields}
        </Disclosure>
      )}
    </div>
  );
}
