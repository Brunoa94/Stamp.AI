/**
 * Which coins overlay the Describe step shows over its title and prompt, and
 * whether the user can generate. Overlays wait for auth and coins to load.
 */

interface CoinsOverlayInputI {
  isAuthLoading: boolean;
  isAuthenticated: boolean;
  isCoinsLoading: boolean;
  isCoinsError: boolean;
  hasCoins: boolean;
}

export function getCoinsOverlayState({
  isAuthLoading,
  isAuthenticated,
  isCoinsLoading,
  isCoinsError,
  hasCoins,
}: CoinsOverlayInputI) {
  const showLoginOverlay = !isAuthLoading && !isAuthenticated;
  const showLoadErrorOverlay = !isAuthLoading && isAuthenticated && isCoinsError;
  const showNoCoinsOverlay =
    !isAuthLoading && isAuthenticated && !isCoinsLoading && !isCoinsError && !hasCoins;

  return {
    showLoginOverlay,
    showLoadErrorOverlay,
    showNoCoinsOverlay,
    hasOverlay: showLoginOverlay || showLoadErrorOverlay || showNoCoinsOverlay,
    canGenerate: isAuthenticated && !isCoinsError && hasCoins,
  };
}
