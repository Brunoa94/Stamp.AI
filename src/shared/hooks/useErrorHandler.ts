import { ErrorCodeT } from "@/shared-types";
import { ERROR_CODES } from "@/shared/constants/errorMessages";
import { useCallback } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { captureError } from "@/lib/observability/errorCapture";
import { UserFacingError } from "@/shared/errors/UserFacingError";

export interface UseErrorHandlerOptionsI {
  showToast?: boolean;
  customMessages?: Partial<Record<ErrorCodeT, string>>;
}

// Only codes in ERROR_CODES have a translation under `errors.<CODE>`.
// Treating an arbitrary backend string as a code would render a missing
// translation key to the user, so anything else must fall back.
const isKnownErrorCode = (value: unknown): value is ErrorCodeT =>
  typeof value === "string" && ERROR_CODES.includes(value as ErrorCodeT);

const findEmbeddedErrorCode = (text: string): ErrorCodeT | undefined =>
  ERROR_CODES.find((code) => text.includes(code));

interface ClassifiedErrorI {
  errorCode: ErrorCodeT;
  hasCode: boolean;
  /** Kept for observability only: never shown to the user. */
  rawMessage: string | null;
}

/** Find the known error code in the shapes errors arrive in. */
const classifyError = (error: unknown): ClassifiedErrorI => {
  // The shapes errors arrive in; every field is checked before use.
  const shape = (error ?? {}) as {
    code?: unknown;
    error?: unknown;
    message?: unknown;
    response?: { data?: { error?: unknown } };
  };

  // Extract error code from different error formats. Each candidate field
  // is only accepted when it is a known ErrorCodeT — backends also put
  // free-text messages and third-party codes (Stripe, Postgres) in these
  // fields, and those must not be looked up as translation keys.
  if (isKnownErrorCode(shape.code)) {
    // Typed app error: { code: "ERROR_CODE" }
    return { errorCode: shape.code, hasCode: true, rawMessage: null };
  }
  if (isKnownErrorCode(shape.error)) {
    // Structured error object: { error: "ERROR_CODE" }
    return { errorCode: shape.error, hasCode: true, rawMessage: null };
  }
  if (isKnownErrorCode(shape.response?.data?.error)) {
    // Axios-style response: { response: { data: { error: "ERROR_CODE" } } }
    return { errorCode: shape.response.data.error, hasCode: true, rawMessage: null };
  }

  // Backend error codes are embedded in the message by ErrorClient:
  // "Service - Action failed: HTTP 400: ERROR_CODE"
  // Scan the message (or a free-text `error` field) for any known ErrorCodeT
  // to surface the mapped UX message.
  const rawMessage =
    typeof shape.message === "string" && shape.message
      ? shape.message
      : typeof shape.error === "string"
        ? shape.error
        : null;
  const embedded = rawMessage ? findEmbeddedErrorCode(rawMessage) : undefined;
  return embedded
    ? { errorCode: embedded, hasCode: true, rawMessage }
    : { errorCode: "UNKNOWN_ERROR", hasCode: false, rawMessage };
};

export const useErrorHandler = (options: UseErrorHandlerOptionsI = {}) => {
  const { showToast = true, customMessages = {} } = options;
  const t = useTranslations("errors");

  // Resolve the user-facing message. Prefer a caller override, then the
  // translated message for a known code, then a UserFacingError's own
  // message, and finally the fallback. Any other message is technical
  // (database, fetch, ErrorClient context) and never shown.
  const resolveMessage = useCallback(
    (error: unknown, { errorCode, hasCode }: ClassifiedErrorI, fallbackMessage?: string) => {
      if (hasCode && errorCode !== "UNKNOWN_ERROR") {
        return customMessages[errorCode] || t(errorCode);
      }
      if (error instanceof UserFacingError && error.message) {
        return error.message;
      }
      return fallbackMessage ?? t("UNKNOWN_ERROR");
    },
    [customMessages, t],
  );

  /** The user-facing message for an error, without logging or a toast (for inline errors). */
  const getErrorMessage = useCallback(
    (error: unknown, fallbackMessage?: string) =>
      resolveMessage(error, classifyError(error), fallbackMessage),
    [resolveMessage],
  );

  const handleError = useCallback((error: unknown) => {
    const classified = classifyError(error);
    const { errorCode, hasCode, rawMessage } = classified;
    const errorMessage = resolveMessage(error, classified);

    // Capture error to Sentry
    captureError(error, {
      errorCode,
      service: "useErrorHandler",
      metadata: { hasCode, rawMessage },
    });

    // Show toast notification
    if (showToast) {
      const toastMessage = hasCode && errorCode !== "UNKNOWN_ERROR"
        ? t("withCode", { message: errorMessage, code: errorCode })
        : errorMessage;

      toast.error(toastMessage, {
        duration: 5000,
      });
    }

    return {
      code: errorCode,
      message: errorMessage,
      originalError: error,
    };
  }, [showToast, resolveMessage, t]);

  const handleSuccess = useCallback((message: string) => {
    if (showToast) {
      toast.success(message, {
        duration: 3000,
      });
    }
  }, [showToast]);

  return {
    handleError,
    getErrorMessage,
    handleSuccess,
  };
};
