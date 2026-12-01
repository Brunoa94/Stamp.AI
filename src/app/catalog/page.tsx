import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { StructuredData } from "@/features/seo/StructuredData";
import { pageSchema } from "@/features/seo/schemas/page";
import { toLanguageTag } from "@/i18n/locales";
import { itemListSchema } from "@/features/seo/schemas/itemList";
import { mapProductsToSchemaData } from "@/features/seo/lib/productSchemaMapper";
import { generatePageMetadata } from "@/features/seo/metadata/pageMetadata";
import { PAGE_KEYWORDS } from "@/features/seo/config/keywords";
import { SITE_URL } from "@/features/seo/config/site";
import { getCachedAllProductsWithPricing } from "@/lib/supabase/server-cache";
import { mapProductsToCatalogDisplay } from "@/features/catalog/lib/mappers/catalogProductMapper";
import { productTextFor } from "@/shared/constants/productText/productTextByLocale";
import { groupProductsByCategory } from "@/features/catalog/lib/helpers/groupProductsByCategory";
import { CatalogPageContent } from "@/features/catalog/ui/CatalogPageContent";
import { CatalogTypeImagePreload } from "@/features/catalog/ui/components/CatalogTypeImagePreload";
import { CATALOG_TYPE_PARAM } from "@/features/catalog/lib/constants/catalogProductTypes";

export const revalidate = 1800;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("catalog.meta");

  return generatePageMetadata({
    title: t("title"),
    description: t("description"),
    path: "/catalog",
    keywords: [...(t.raw("keywords") as string[]), ...PAGE_KEYWORDS.catalog],
  });
}

interface PropsI {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

// Reading searchParams costs no caching: the next-intl request config reads
// cookies, so this page already renders per request (revalidate caches the data)
export default async function CatalogPage({ searchParams }: PropsI) {
  const productsWithPricing = await getCachedAllProductsWithPricing();
  const type = (await searchParams)[CATALOG_TYPE_PARAM];
  const tMeta = await getTranslations("catalog.meta");
  const locale = await getLocale();

  const sections = groupProductsByCategory(
    mapProductsToCatalogDisplay(productsWithPricing, productTextFor(locale))
  );

  // SEO schemas only advertise real synced prices, never the fallback.
  // They keep the English product text: SEO is not localized.
  const productSchemaEntries = mapProductsToSchemaData(
    productsWithPricing.filter((p) => p.totalPriceCents > 0),
    tMeta("description"),
    `${SITE_URL}/catalog`
  );

  return (
    <>
      <StructuredData
        data={pageSchema(
          {
            name: tMeta("title"),
            description: tMeta("description"),
            url: `${SITE_URL}/catalog`,
            inLanguage: toLanguageTag(locale),
          },
          [
            { name: "Home", url: SITE_URL },
            { name: tMeta("title"), url: `${SITE_URL}/catalog` },
          ]
        )}
      />
      <StructuredData
        data={itemListSchema(tMeta("title"), productSchemaEntries)}
      />
      <CatalogTypeImagePreload
        products={sections.flatMap((section) => section.products)}
        type={typeof type === "string" ? type : null}
      />
      <CatalogPageContent sections={sections} />
    </>
  );
}
