import { useProductOfMonth } from "@/shared/queries/catalogQueries";
import { useProductText } from "@/shared/queries/productTextQueries";
import { mapProductOfMonth } from "../mappers/productCardMapper";

/**
 * The Product of the Month, with its title and description in the visitor's
 * language. `isPending` is true until the first answer (also during the
 * server render), so the section can hold its space instead of growing in.
 */
export function useLocalizedProductOfMonth() {
  const productText = useProductText();
  const { data: product, isPending } = useProductOfMonth();

  return {
    product,
    isPending,
    text: product ? mapProductOfMonth(product, productText) : null,
  };
}
