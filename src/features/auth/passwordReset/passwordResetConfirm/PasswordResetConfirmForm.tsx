"use client";

import { usePasswordResetConfirmForm } from "./usePasswordResetConfirmForm";
import { PasswordResetSuccess } from "./PasswordResetSuccess";
import { PasswordResetError } from "./PasswordResetError";
import { PasswordResetConfirmSkeleton } from "./PasswordResetConfirmSkeleton";
import { FormField } from "@/features/ui/form-field";
import { Button } from "@/features/ui/button";
import { Paragraph } from "@/features/ui/paragraph";
import { Lock } from "lucide-react";
import { useTranslations } from "next-intl";
import { useValidationMessage } from "@/shared/hooks/useValidationMessage";

export function PasswordResetConfirmForm() {
  const {
    register,
    handleSubmit,
    onSubmit,
    isPending,
    isSuccess,
    isCheckingSession,
    isError,
    errors,
  } = usePasswordResetConfirmForm();
  const t = useTranslations("auth.passwordReset.confirm");
  const tPage = useTranslations("auth.resetPasswordPage");
  const ve = useValidationMessage();

  if (isSuccess) {
    return (
      <div className="mt-5">
        <PasswordResetSuccess />
      </div>
    );
  }

  if (isCheckingSession) {
    return (
      <div className="mt-5">
        <PasswordResetConfirmSkeleton />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="mt-5">
        <PasswordResetError />
      </div>
    );
  }

  // The intro only makes sense while the form is usable, not above the
  // invalid-link error or the success message
  return (
    <>
      <Paragraph
        variant="sm"
        className="text-center text-(--color-stamp-taupe)"
      >
        {tPage("description")}
      </Paragraph>
      <form onSubmit={handleSubmit(onSubmit)} className="mt-8 space-y-6">
        <div className="space-y-6">
          <FormField
            id="password"
            label={t("newPassword")}
            type="password"
            error={ve(errors.password?.message)}
            register={register("password")}
            variant="stamp-auth"
            leadingIcon={<Lock className="h-5 w-5" />}
          />

          <FormField
            id="confirmPassword"
            label={t("confirmNewPassword")}
            type="password"
            error={ve(errors.confirmPassword?.message)}
            register={register("confirmPassword")}
            variant="stamp-auth"
            leadingIcon={<Lock className="h-5 w-5" />}
          />
        </div>

        <Button
          type="submit"
          disabled={isPending}
          variant="primary"
          className="w-full"
        >
          {isPending ? t("resetting") : t("resetPassword")}
        </Button>
      </form>
    </>
  );
}
