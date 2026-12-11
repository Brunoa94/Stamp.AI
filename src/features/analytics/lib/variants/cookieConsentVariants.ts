import { cva } from "class-variance-authority";

/**
 * The consent banner's explanation. Below `sm` it stays two lines until the
 * visitor opens the details, so the banner doesn't cover the page.
 */
export const cookieConsentBodyVariants = cva(
  "mt-1.5 text-sm text-(--color-stamp-chocolate) sm:mt-2 sm:text-base",
  {
    variants: {
      expanded: {
        true: "",
        false: "line-clamp-2 sm:line-clamp-none",
      },
    },
    defaultVariants: { expanded: false },
  },
);

/** The Cookie Policy link: hidden with the collapsed details below `sm`. */
export const cookieConsentPolicyLinkVariants = cva(
  "font-semibold underline underline-offset-4 hover:text-(--color-stamp-gold-text) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--color-stamp-chocolate)",
  {
    variants: {
      expanded: {
        true: "inline",
        false: "hidden sm:inline",
      },
    },
    defaultVariants: { expanded: false },
  },
);

/** Chevron on the "Details" toggle; points up while the details are open. */
export const cookieConsentChevronVariants = cva(
  "size-4 transition-transform duration-200 motion-reduce:transition-none",
  {
    variants: {
      expanded: {
        true: "rotate-180",
        false: "",
      },
    },
    defaultVariants: { expanded: false },
  },
);
