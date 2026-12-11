"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { ChevronDown } from "lucide-react";
import { Button } from "@/features/ui/button";
import { Paragraph } from "@/features/ui/paragraph";
import { Span } from "@/features/ui/span";
import { CONSENT_OPEN_EVENT } from "../lib/constants/consent";
import { writeConsent, type AnalyticsConsentType } from "../lib/helpers/consent";
import { useAnalyticsConsent } from "../lib/hooks/useAnalyticsConsent";
import {
  cookieConsentBodyVariants,
  cookieConsentChevronVariants,
  cookieConsentPolicyLinkVariants,
} from "../lib/variants/cookieConsentVariants";

/**
 * Asks for analytics consent until the visitor decides, and again when they
 * open "Cookie settings". Non-modal: the page stays usable, and Google
 * Analytics is not loaded until "Accept analytics" is chosen. Compact below
 * `sm`: the explanation is clamped behind a "Details" toggle and the two
 * choices sit side by side, so the banner leaves the page's actions visible.
 */
export function CookieConsentBanner() {
  const t = useTranslations("cookieConsent");
  const consent = useAnalyticsConsent();
  const [reopened, setReopened] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const bodyId = useId();
  const acceptRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const open = () => setReopened(true);
    window.addEventListener(CONSENT_OPEN_EVENT, open);
    return () => window.removeEventListener(CONSENT_OPEN_EVENT, open);
  }, []);

  useEffect(() => {
    // Opened on request: move focus into the banner for keyboard users.
    if (reopened) acceptRef.current?.focus();
  }, [reopened]);

  if (consent === "unknown" || (consent !== null && !reopened)) return null;

  const decide = (analytics: AnalyticsConsentType) => {
    writeConsent(analytics);
    setReopened(false);
  };

  return (
    <section
      aria-label={t("title")}
      className="fixed inset-x-4 bottom-4 z-50 mx-auto max-w-xl rounded-xl border border-(--color-stamp-divider) bg-(--color-stamp-white) p-3 shadow-(--shadow-stamp-card-hover) sm:p-6 md:right-auto md:left-6"
    >
      <div className="flex items-center justify-between gap-3">
        <Span as="div" variant="label" className="text-(--color-stamp-gold-text)">
          {t("title")}
        </Span>
        <Button
          variant="unstyled"
          aria-expanded={expanded}
          aria-controls={bodyId}
          onClick={() => setExpanded((open) => !open)}
          className="-my-1 flex min-h-8 items-center gap-1 rounded-md px-1 text-xs font-semibold text-(--color-stamp-chocolate) underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--color-stamp-chocolate) sm:hidden"
        >
          {t("details")}
          <ChevronDown aria-hidden className={cookieConsentChevronVariants({ expanded })} />
        </Button>
      </div>
      <Paragraph id={bodyId} variant="xs" className={cookieConsentBodyVariants({ expanded })}>
        {t("body")}{" "}
        <Link href="/cookies" className={cookieConsentPolicyLinkVariants({ expanded })}>
          {t("policyLink")}
        </Link>
      </Paragraph>
      <div className="mt-3 flex gap-2 sm:mt-4 sm:flex-wrap sm:gap-3">
        <Button
          ref={acceptRef}
          variant="primary-compact"
          onClick={() => decide("granted")}
          className="min-w-0 flex-1 px-2 py-2.5 text-xs whitespace-normal sm:flex-none sm:px-5 sm:py-3 sm:text-sm"
        >
          {t("accept")}
        </Button>
        <Button
          variant="secondary-compact"
          onClick={() => decide("denied")}
          className="min-w-0 flex-1 px-2 py-2 text-xs whitespace-normal sm:flex-none sm:px-5 sm:py-2.5 sm:text-sm"
        >
          {t("reject")}
        </Button>
      </div>
    </section>
  );
}
