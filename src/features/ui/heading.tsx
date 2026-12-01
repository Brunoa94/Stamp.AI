import { cn } from "@/lib/utils";

/**
 * Heading
 *
 * Typography atom for headings.
 * Encapsulates: font-family, font-size (responsive), line-height, letter-spacing, text-transform.
 * All other styling (color, margin, opacity, effects) must come from the caller via `className`.
 *
 * Variants:
 * - display        Massive fluid viewport-relative title (Sanchez)
 * - sectionDisplay Section header h2 — 3xl→5xl, sentence case (Sanchez)
 * - sectionSlab    Section header h2 — smaller slab-serif style (Sanchez)
 * - cta            CTA section h2 — large fluid viewport-relative title (Sanchez)
 * - section        Section header h2 — 5xl→7xl (Sanchez)
 * - title          Interior page title — fixed responsive scale 5xl→7xl (Sanchez)
 * - spaced         Wide-tracked uppercase title (404 page) — 4xl→6xl (Sanchez)
 * - panelTitle     Split-panel h2 — fluid size that fits a half-width grid column (Sanchez)
 * - panelTitleCompact Compact panel h2 — smaller fluid size for profile cards (Sanchez)
 * - card           Card / step h3 — 3xl→4xl (Sanchez)
 * - preview        Mock app screen title in the homepage flow preview — 4xl→5xl, tight (Sanchez)
 * - cardCompact    Compact card title — xl (Sanchez)
 * - question       FAQ summary — 2xl→3xl (Sanchez)
 * - faqQuestion    Homepage FAQ card question — xl→2xl (Inter, like the body)
 * - item           Product name / testimonial author — xl→2xl (Inter)
 * - itemCompact    Compact product name — base (Inter)
 * - price          Large price display — 2xl (Inter)
 * - priceCompact   Compact price display — xl (Inter)
 * - priceMini      Small inline price — base (Inter)
 */

const headingVariants = {
  display:
    "font-heading font-normal text-[12vw] md:text-[10vw] lg:text-[8vw] leading-[0.9] tracking-tight",
  sectionDisplay:
    "font-heading font-normal text-3xl md:text-4xl lg:text-5xl tracking-tight leading-tight",
  sectionSlab:
    "font-heading font-normal text-2xl md:text-3xl lg:text-4xl tracking-tight leading-tight",
  cta: "font-heading font-normal text-[10vw] md:text-[8vw] lg:text-[6vw] leading-[0.95] tracking-tight",
  section:
    "font-heading font-normal text-2xl md:text-5xl lg:text-7xl tracking-tight leading-none",
  title:
    "font-heading font-normal text-5xl md:text-6xl lg:text-7xl tracking-tight leading-none",
  spaced:
    "font-heading font-normal text-4xl md:text-6xl tracking-[0.25em] leading-none uppercase",
  panelTitle:
    "font-heading font-normal text-[clamp(1.875rem,9vw,3.75rem)] md:text-[clamp(2.5rem,4.75vw,6rem)] tracking-tight leading-none",
  panelTitleCompact:
    "font-heading font-normal text-3xl md:text-4xl tracking-tight leading-none",
  card: "font-heading font-normal text-3xl md:text-4xl tracking-tight leading-tight",
  preview: "font-heading font-normal text-4xl sm:text-5xl tracking-tight leading-none",
  cardCompact: "font-heading font-normal text-xl tracking-tight leading-tight",
  question:
    "font-heading font-normal text-2xl md:text-3xl tracking-tight leading-tight",
  faqQuestion: "font-body font-semibold text-xl md:text-2xl tracking-tight leading-snug",
  item: "font-body font-semibold text-xl md:text-2xl tracking-tight",
  itemCompact: "font-body font-semibold text-lg md:text-xl tracking-tight",
  price: "font-body font-bold text-xl md:text-2xl tracking-tight",
  priceCompact: "font-body font-bold text-xl tracking-tight",
  priceMini: "font-body font-semibold text-base tracking-tight",
} as const;

type HeadingVariant = keyof typeof headingVariants;
type HeadingTag = "h1" | "h2" | "h3" | "h4" | "h5" | "h6" | "div" | "span";

interface HeadingProps {
  as?: HeadingTag;
  variant?: HeadingVariant;
  unstyled?: boolean;
  className?: string;
  /** Lets a section point `aria-labelledby` at its heading */
  id?: string;
  /** For moving focus to the heading, e.g. when a dialog without a trigger closes */
  ref?: React.Ref<HTMLHeadingElement>;
  /** -1 makes the heading focusable from script only */
  tabIndex?: number;
  children: React.ReactNode;
}

export function Heading({
  as: Tag = "h2",
  variant = "card",
  unstyled = false,
  className,
  id,
  ref,
  tabIndex,
  children,
}: HeadingProps) {
  return (
    <Tag
      id={id}
      ref={ref}
      tabIndex={tabIndex}
      className={cn(!unstyled && headingVariants[variant], className)}
    >
      {children}
    </Tag>
  );
}
