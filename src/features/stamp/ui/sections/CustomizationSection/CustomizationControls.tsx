"use client";

import { ArrowRight } from "lucide-react";
import { useTranslations } from "next-intl";
import { Span } from "@/features/ui/span";
import { Button } from "@/features/ui/button";
import { ColorSwatches } from "./ColorSwatches";
import { SizeSelector } from "./SizeSelector";
import { PrintPositionSelector } from "../../components/PrintPositionSelector/PrintPositionSelector";
import { useDesignAdjustment } from "../../../lib/hooks/useDesignAdjustment";
import { useRegisterMobileAction } from "../../../lib/hooks/useMobileStepAction";
import type { SizeType } from "../../../lib/types/stampTypes";
import type { VariantOptionKindType } from "@/shared/helpers/productCategoryDetector";
import { useSizeLabel } from "../../../lib/hooks/useSizeLabel";
import { SplitToneText } from "../../components/SplitToneText";
import { StampStepTitle } from "../../components/StampStepTitle";
import { StampTitleAccent } from "../../components/StampTitleAccent";

/**
 * CustomizationControls
 *
 * Right panel with customization controls (color/size selection)
 *
 * On desktop: Shows "Create Product" button
 * On mobile flow: Shows color/size + print position selector + "Continue to Preview" button in sticky footer,
 * or "Create Product" when there is no preview step (onContinueToPreview omitted)
 */

interface PropsI {
  colors: string[];
  colorOptionKind?: VariantOptionKindType;
  selectedColor?: string;
  sizes: SizeType[];
  selectedSize: SizeType;
  isLoadingColors: boolean;
  hasProduct: boolean;
  canCreate: boolean;
  isFinalizing: boolean;
  onSelectColor: (color: string) => void;
  onSelectSize: (size: SizeType) => void;
  onCreateProduct: () => void;
  // Mobile flow props
  isMobileFlow?: boolean;
  /** Omitted when the product has no placement to preview */
  onContinueToPreview?: () => void;
}

export function CustomizationControls({
  colors,
  colorOptionKind = "color",
  selectedColor,
  sizes,
  selectedSize,
  isLoadingColors,
  hasProduct,
  canCreate,
  isFinalizing,
  onSelectColor,
  onSelectSize,
  onCreateProduct,
  isMobileFlow = false,
  onContinueToPreview,
}: PropsI) {
  const t = useTranslations("stamp.customization");
  const { formatSize } = useSizeLabel();
  const {
    availablePrintPositions,
    printPositionConfigs,
    togglePrintPosition,
    selectPrintPosition,
    positionSelectionMode,
  } = useDesignAdjustment();

  // Check if color and size are selected (for mobile continue button)
  const hasColorSelected = colors.length === 0 || Boolean(selectedColor);
  const hasSizeSelected = sizes.length <= 1 || Boolean(selectedSize);
  const canContinue = hasColorSelected && hasSizeSelected;
  const goesToPreview = isMobileFlow && Boolean(onContinueToPreview);

  // Register action for mobile sticky footer (Step 6)
  useRegisterMobileAction(6, {
    action: goesToPreview && onContinueToPreview ? onContinueToPreview : onCreateProduct,
    label: goesToPreview ? t("continueToPreview") : (isFinalizing ? t("creating") : t("createProduct")),
    disabled: goesToPreview ? !canContinue : !canCreate,
    loading: !goesToPreview && isFinalizing,
  });

  return (
    <div className="p-6 pt-24 pb-28 md:pb-6 md:p-10 md:pt-10 lg:p-16 xl:p-24 flex flex-col justify-center bg-(--color-stamp-white) md:bg-transparent">
      <StampStepTitle>
        {t.rich("title", {
          accent: (chunks) => <StampTitleAccent>{chunks}</StampTitleAccent>,
        })}
      </StampStepTitle>

      <div className="space-y-6 md:space-y-12 mb-8 md:mb-12">
        {/* Only show color swatches if there are multiple colors to choose from */}
        {colors.length > 1 && (
          <ColorSwatches
            colors={colors}
            optionKind={colorOptionKind}
            selectedColor={selectedColor}
            isLoading={isLoadingColors}
            hasProduct={hasProduct}
            onSelectColor={onSelectColor}
          />
        )}

        {/* Only show size selector if there's more than one size option */}
        {sizes.length > 1 ? (
          <SizeSelector
            sizes={sizes}
            selectedSize={selectedSize}
            onSelectSize={onSelectSize}
          />
        ) : sizes.length === 1 ? (
          <div>
            <Span as="p" variant="label" className="mb-2">
              <SplitToneText tone="muted">{t("sizeLabel")}</SplitToneText>
            </Span>
            <Span variant="sm">
              <SplitToneText>{formatSize(sizes[0])}</SplitToneText>
            </Span>
          </div>
        ) : null}

        {/* Mobile flow: Show print position selector here */}
        {isMobileFlow && availablePrintPositions.length > 0 && (
          <PrintPositionSelector
            availablePositions={availablePrintPositions}
            printPositionConfigs={printPositionConfigs}
            onTogglePosition={
              positionSelectionMode === "single"
                ? selectPrintPosition
                : togglePrintPosition
            }
            selectionMode={positionSelectionMode}
            disabled={isFinalizing}
          />
        )}
      </div>

      {/* Buttons - hidden on mobile, shown in sticky footer */}
      <div className="hidden md:block">
        {isMobileFlow && onContinueToPreview ? (
          // Mobile flow: Continue to Preview button (only shown on tablet+)
          <Button
            variant="primary"
            onClick={onContinueToPreview}
            disabled={!canContinue}
            className="w-full gap-3"
          >
            {t("continueToPreview")}
            <ArrowRight className="w-5 h-5" />
          </Button>
        ) : (
          // Desktop: Create Product button
          <Button
            variant="primary"
            onClick={onCreateProduct}
            disabled={!canCreate}
            className="w-full"
          >
            {isFinalizing ? t("creating") : t("createProduct")}
          </Button>
        )}
      </div>
    </div>
  );
}
