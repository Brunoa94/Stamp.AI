import type { Metadata } from "next";
import { Suspense } from "react";
import { useTranslations } from "next-intl";
import { PasswordResetConfirmForm } from "@/features/auth/passwordReset/passwordResetConfirm/PasswordResetConfirmForm";
import { PasswordResetConfirmSkeleton } from "@/features/auth/passwordReset/passwordResetConfirm/PasswordResetConfirmSkeleton";
import { PAGE_METADATA_CONFIGS } from "@/features/seo/metadata/pageConfigs";
import { Heading } from "@/features/ui/heading";
import { AuthPageCard } from "@/features/auth/ui/components/AuthPageCard";

export const metadata: Metadata = {
  title: PAGE_METADATA_CONFIGS.resetPassword.title,
  description: PAGE_METADATA_CONFIGS.resetPassword.description,
  robots: {
    index: false,
    follow: false,
  },
};

export default function ResetPasswordPage() {
  const t = useTranslations("auth.resetPasswordPage");

  return (
    <AuthPageCard>
      <Heading as="h1" variant="card" className="text-(--color-stamp-chocolate)">
        {t("title")}
      </Heading>
      {/* The form renders the intro itself, only when the reset link is usable */}
      <div className="mt-3 text-left">
        <Suspense
          fallback={
            <div className="mt-5">
              <PasswordResetConfirmSkeleton />
            </div>
          }
        >
          <PasswordResetConfirmForm />
        </Suspense>
      </div>
    </AuthPageCard>
  );
}
