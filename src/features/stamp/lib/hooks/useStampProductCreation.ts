// REFACTOR: THIS FILE SHOULD BE BETTER DECOMPOSED IN ORDER TO FOLLOW THE PATTERNS OF THE PROJECT
"use client";

import { useRef } from "react";
import { toast } from "sonner";
import { useTranslations } from "next-intl";
import { useStampNavigation } from "./useStampNavigation";
import {
  useStampFinalization,
  useStampSelectedImage,
} from "./useStampSelectors";
import { useCreateCustomProduct } from "@/shared/queries/productQueries";
import { useEnsureGuestSession } from "@/shared/queries/authQueries";
import { useErrorHandler } from "@/shared/hooks/useErrorHandler";
import { UserFacingError } from "@/shared/errors/UserFacingError";
import {
  logStampError,
  logStampInfo,
  logStampWarn,
} from "../helpers/stampLogger";
import { withTimeout } from "@/lib/promiseUtils";
import { getProductConfig } from "@/lib/printPlacement/config";
import { useStampFlowStore } from "../stores/stampFlowStore";
import { STAMP_TOTAL_STEPS } from "../constants/stampSteps";
import {
  createdProductCacheKey,
  readCreatedProduct,
  saveCreatedProduct,
} from "../helpers/createdProductCache";
import type {
  MockupImageType,
  PlacementParamsType,
} from "../types/stampFlowTypes";

/**
 * useStampProductCreation
 *
 * Hook for handling product creation in Stamp.
 * Integrates with Printify to create custom products.
 *
 * Error Handling Pattern:
 * - Implements idempotency checks to prevent duplicate operations
 * - Uses timeout handling for long-running operations
 * - Provides clear user-facing error messages with recovery paths
 */

const PRODUCT_CREATION_TIMEOUT_MS = 120_000; // 2 minutes

class ProductCreationTimeoutError extends UserFacingError {
  constructor(message: string) {
    super(message);
    this.name = "ProductCreationTimeoutError";
  }
}

interface CreateProductParamsType {
  blueprintId: number;
  printProviderId: number;
  fabricColor: string;
  size: string;
  /** User-selected print positions with placements (Step 6 adjustment). */
  printPositions?: { position: string; placement: PlacementParamsType }[];
}

export function useStampProductCreation() {
  const t = useTranslations("stamp.errors.productCreation");
  const { nextStep, advanceFrom, goToStep } = useStampNavigation();
  const { handleError } = useErrorHandler();

  const { selectedImageUrl, enhancedPrompt } = useStampSelectedImage();
  const {
    setIsFinalizing,
    setCreatedProductId,
    setCreatedVariantId,
    setMockupImageUrl,
    setMockupImages,
    setProductionProgress,
  } = useStampFinalization();

  const createProductMutation = useCreateCustomProduct();
  const ensureGuestSession = useEnsureGuestSession();

  // Idempotency: Track if creation is in progress to prevent duplicates
  const isCreatingRef = useRef(false);

  const handleCreateProduct = async ({
    blueprintId,
    printProviderId,
    fabricColor,
    size,
    printPositions,
  }: CreateProductParamsType) => {
    // Idempotency check: Prevent duplicate operations
    if (isCreatingRef.current) {
      logStampWarn({
        scope: "useStampProductCreation",
        event: "duplicate_product_creation_ignored",
        metadata: {
          blueprintId,
          printProviderId,
          fabricColor,
          size,
        },
      });
      return;
    }

    // Validate required data
    if (!selectedImageUrl) {
      handleError(new UserFacingError(t("noDesign")));
      goToStep(2);
      return;
    }

    // This tab already created a product from this exact design and set of
    // options: reopen it on review instead of creating a duplicate.
    const cacheKey = createdProductCacheKey({
      blueprintId,
      printProviderId,
      fabricColor,
      size,
      imageUrl: selectedImageUrl,
      printPositions,
    });
    const existingProduct = readCreatedProduct(cacheKey);
    if (existingProduct) {
      logStampInfo({
        scope: "useStampProductCreation",
        event: "product_creation_already_completed",
        metadata: {
          blueprintId,
          printProviderId,
          fabricColor,
          size,
          createdProductId: existingProduct.productId,
        },
      });
      setCreatedProductId(existingProduct.productId);
      setCreatedVariantId(existingProduct.variantId);
      setMockupImages(existingProduct.mockupImages);
      setMockupImageUrl(existingProduct.mockupImageUrl);
      toast.info(t("alreadyCreated"));
      // Straight to final review: the production step only advances when a
      // creation request is in flight.
      useStampFlowStore.getState().setCurrentStep(STAMP_TOTAL_STEPS);
      return;
    }

    if (!blueprintId || !printProviderId) {
      handleError(new UserFacingError(t("noProduct")));
      goToStep(5);
      return;
    }

    if (!size) {
      handleError(new UserFacingError(t("noSize")));
      return;
    }

    // Set idempotency lock
    isCreatingRef.current = true;

    // Product creation is the first server call that needs an identity, so a
    // guest's anonymous session starts here (not on upload or browsing).
    let owner: { id: string };
    try {
      owner = await ensureGuestSession();
    } catch (error) {
      logStampError({
        scope: "useStampProductCreation",
        event: "guest_session_failed",
        error,
        metadata: { blueprintId, printProviderId },
      });
      handleError(new UserFacingError(t("guestSession")));
      isCreatingRef.current = false;
      return;
    }

    setIsFinalizing(true);
    setProductionProgress(0);
    // Clear previous mockup to prevent stale image flash on FinalReviewSection
    setMockupImageUrl(undefined);

    // Navigate to production step
    nextStep();

    // Simulate production progress
    const progressInterval = setInterval(() => {
      setProductionProgress((prev) => {
        if (prev >= 90) {
          clearInterval(progressInterval);
          return 90;
        }
        return prev + 10;
      });
    }, 600);

    try {
      // Wrap mutation with timeout
      const product = await withTimeout(
        createProductMutation.mutateAsync({
          blueprint_id: blueprintId,
          print_provider_id: printProviderId,
          image_url: selectedImageUrl,
          title: enhancedPrompt || "Custom Design",
          description: enhancedPrompt || "AI-generated custom design",
          user_id: owner.id,
          selected_color: fabricColor,
          selected_size: size,
          ...(printPositions?.length
            ? { print_positions: printPositions }
            : {}),
        }),
        PRODUCT_CREATION_TIMEOUT_MS,
        new ProductCreationTimeoutError(
          t("timeout", {
            seconds: Math.round(PRODUCT_CREATION_TIMEOUT_MS / 1000),
          }),
        ),
      );

      logStampInfo({
        scope: "useStampProductCreation",
        event: "product_creation_succeeded",
        metadata: {
          blueprintId,
          printProviderId,
          fabricColor,
          size,
          createdProductId: product.id,
        },
      });

      clearInterval(progressInterval);
      setProductionProgress(100);

      // Store product data
      setCreatedProductId(product.id);

      // Store variant ID for cart - prefer selected_variant_id (exact color/size match)
      // Fall back to first variant only if selected_variant_id is not available
      if (product.selected_variant_id) {
        setCreatedVariantId(product.selected_variant_id);
        logStampInfo({
          scope: "useStampProductCreation",
          event: "using_selected_variant_id",
          metadata: {
            selected_variant_id: product.selected_variant_id,
            fabricColor,
            size,
          },
        });
      } else if (product.variants && product.variants.length > 0) {
        // Fallback: first enabled variant. The list holds every blueprint
        // variant, and a disabled one would be fulfilled in the wrong color/size.
        const firstVariantId = (product.variants.find((variant) => variant.is_enabled) ?? product.variants[0]).id;
        setCreatedVariantId(firstVariantId);
        logStampWarn({
          scope: "useStampProductCreation",
          event: "fallback_to_first_variant",
          metadata: {
            firstVariantId,
            fabricColor,
            size,
            note: "selected_variant_id not returned from server",
          },
        });
      }

      const productMapper = (
        { img }: {
          img: {
            src: string;
            variant_ids?: number[];
            position?: string;
            is_default?: boolean;
          };
        },
      ): MockupImageType =>
        ({
          src: img.src,
          variant_ids: img.variant_ids || [],
          position: img.position || "front",
          is_default: img.is_default || false,
        }) as MockupImageType;

      // Store all mockup images for carousel
      if (product.images && product.images.length > 0) {
        const mappedImages = product.images.map((
          img: {
            src: string;
            variant_ids?: number[];
            position?: string;
            is_default?: boolean;
          },
        ) => productMapper({ img }));

        // Check if back printing is selected
        const isBackPrintSelected = printPositions?.some(
          (pos) => pos.position === "back",
        );

        // Get the product config to check for backPrintDefaultImageIndex
        const productConfig = getProductConfig(blueprintId);
        const backImageIndex = productConfig.backPrintDefaultImageIndex;

        // Determine primary image index based on print position
        // If back print is selected and product has a backPrintDefaultImageIndex, use that
        let primaryImageIndex = 0;
        if (
          isBackPrintSelected &&
          backImageIndex !== undefined &&
          backImageIndex < product.images.length
        ) {
          primaryImageIndex = backImageIndex;
        }

        // Reorder images so the primary image is first (for cart display and carousel)
        const reorderedImages = [...mappedImages];
        if (primaryImageIndex > 0) {
          const [targetImage] = reorderedImages.splice(primaryImageIndex, 1);
          reorderedImages.unshift(targetImage);
        }

        setMockupImages(reorderedImages);
        // Set the primary mockup URL (first image in reordered array)
        setMockupImageUrl(reorderedImages[0].src);
      }

      const created = useStampFlowStore.getState();
      saveCreatedProduct(cacheKey, {
        productId: product.id,
        variantId: created.createdVariantId,
        mockupImageUrl: created.mockupImageUrl,
        mockupImages: created.mockupImages,
      });

      // Advance from production (step 7) to final review after showing the
      // animation, unless the user restarted or left meanwhile
      setTimeout(() => {
        advanceFrom(7);
      }, 1500);

      return product;
    } catch (error) {
      clearInterval(progressInterval);
      setProductionProgress(0);

      if (error instanceof ProductCreationTimeoutError) {
        logStampError({
          scope: "useStampProductCreation",
          event: "product_creation_timeout",
          error,
          metadata: {
            blueprintId,
            printProviderId,
            fabricColor,
            size,
            timeoutMs: PRODUCT_CREATION_TIMEOUT_MS,
          },
        });
        handleError(error);
      } else {
        logStampError({
          scope: "useStampProductCreation",
          event: "product_creation_failed",
          error,
          metadata: {
            blueprintId,
            printProviderId,
            fabricColor,
            size,
          },
        });
      }

      // Go back to customization step on error
      goToStep(6);
      throw error;
    } finally {
      setIsFinalizing(false);
      isCreatingRef.current = false;
    }
  };

  return {
    handleCreateProduct,
    isFinalizing: createProductMutation.isPending,
  };
}
