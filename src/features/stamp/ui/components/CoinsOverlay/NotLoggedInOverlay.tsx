"use client";

import { useTranslations } from "next-intl";
import { LogIn, UserPlus } from "lucide-react";
import { Button } from "@/features/ui/button";
import { Span } from "@/features/ui/span";
import { Separator } from "@/features/ui/separator";
import { Login } from "@/features/auth/ui/components/Login";
import { Register } from "@/features/auth/ui/components/Register";
import { CoinsOverlayShell } from "./CoinsOverlayShell";
import { OverlaySkipButton } from "./OverlaySkipButton";

/**
 * NotLoggedInOverlay
 *
 * Shown when an unauthenticated user tries to generate: prompts to log in
 * or register via the auth dialogs. Guests can still skip generation and
 * continue with their own photo or earlier creations.
 *
 * Register leads (the copy asks them to create an account), Login sits
 * beside it, and the skip is a quiet option below an "or" divider.
 */

interface PropsI {
  onSkip?: () => void;
  hasCachedImages?: boolean;
  hasUploadedImage?: boolean;
}

export function NotLoggedInOverlay({
  onSkip,
  hasCachedImages,
  hasUploadedImage,
}: PropsI) {
  const t = useTranslations("stamp.errors.coins");

  return (
    <CoinsOverlayShell
      testId="coins-overlay-login"
      icon={<LogIn className="h-7 w-7 text-(--color-stamp-gold-text)" />}
      iconClassName="bg-(--color-stamp-gold)/20"
      title={t("notLoggedIn")}
      description={t("notLoggedInDescription")}
    >
      <div className="grid grid-cols-2 gap-3">
        <Register>
          <Button variant="primary-compact" className="w-full gap-2 px-3" asChild>
            <Span unstyled>
              <UserPlus className="h-4 w-4" />
              {t("register")}
            </Span>
          </Button>
        </Register>
        <Login>
          <Button variant="secondary-compact" className="w-full gap-2 px-3" asChild>
            <Span unstyled>
              <LogIn className="h-4 w-4" />
              {t("login")}
            </Span>
          </Button>
        </Login>
      </div>
      {onSkip && (hasUploadedImage || hasCachedImages) && (
        <>
          <div aria-hidden className="flex items-center gap-3">
            <Separator className="flex-1" />
            <Span variant="label" className="text-(--color-stamp-taupe)">
              {t("or")}
            </Span>
            <Separator className="flex-1" />
          </div>
          <OverlaySkipButton
            variant="ghost-stamp"
            onSkip={onSkip}
            hasCachedImages={hasCachedImages}
            hasUploadedImage={hasUploadedImage}
          />
        </>
      )}
    </CoinsOverlayShell>
  );
}
