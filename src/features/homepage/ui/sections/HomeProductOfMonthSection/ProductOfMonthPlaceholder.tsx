/**
 * ProductOfMonthPlaceholder
 *
 * The product of the month spotlight's frame while the product loads: the
 * same chocolate split panel, with an empty photo half and a text half held
 * at the loaded text's height at each breakpoint, so the page doesn't grow
 * when the product arrives.
 */
export function ProductOfMonthPlaceholder() {
  return (
    <section aria-hidden aria-busy="true" className="px-4 py-20 sm:px-6 lg:px-12">
      <div className="mx-auto grid max-w-screen-2xl overflow-hidden rounded-2xl border-2 border-(--color-stamp-gold) bg-(--color-stamp-chocolate) md:grid-cols-2">
        <div className="aspect-4/5 animate-pulse bg-(--color-stamp-sage) motion-reduce:animate-none md:aspect-auto md:min-h-144" />
        <div className="min-h-124 md:min-h-149 lg:min-h-163 xl:min-h-0" />
      </div>
    </section>
  );
}
