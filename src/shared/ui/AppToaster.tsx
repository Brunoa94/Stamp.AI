"use client";

import { Toaster } from "sonner";
import { useMediaQuery } from "@/shared/hooks/useMediaQuery";

/**
 * AppToaster
 *
 * The app-wide toast outlet: top-right on phones, bottom-right elsewhere.
 * The breakpoint matches the one sonner switches to its mobile layout at.
 */
export function AppToaster() {
  const isMobile = useMediaQuery("(max-width: 600px)");

  return (
    <Toaster
      position={isMobile ? "top-right" : "bottom-right"}
      offset={24}
      gap={12}
      toastOptions={{
        unstyled: true,
        classNames: { success: "!pointer-events-none" },
      }}
    />
  );
}
