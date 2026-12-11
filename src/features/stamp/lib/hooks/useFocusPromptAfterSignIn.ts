import { useEffect, useRef } from "react";

/** The Describe step's prompt textarea (PromptInput) */
const PROMPT_INPUT_ID = "prompt-input";

/**
 * Once the user signs in from the Describe step's login overlay, the overlay
 * and the auth dialog's trigger unmount, so the dialog's focus return lands
 * on body. This moves focus to the prompt, the next thing to fill in. It
 * waits a tick so it runs after the dialog's own focus restore, and leaves
 * focus alone if something else already holds it.
 */
export function useFocusPromptAfterSignIn(showLoginOverlay: boolean, isAuthenticated: boolean) {
  const wasShowingLogin = useRef(showLoginOverlay);

  useEffect(() => {
    const signedInFromOverlay = wasShowingLogin.current && isAuthenticated;
    wasShowingLogin.current = showLoginOverlay;
    if (!signedInFromOverlay) return;

    const timer = setTimeout(() => {
      const focused = document.activeElement;
      if (focused && focused !== document.body) return;
      document.getElementById(PROMPT_INPUT_ID)?.focus({ preventScroll: true });
    }, 0);
    return () => clearTimeout(timer);
  }, [showLoginOverlay, isAuthenticated]);
}
