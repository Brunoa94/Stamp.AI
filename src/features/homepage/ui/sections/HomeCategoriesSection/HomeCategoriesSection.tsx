/**
 * HomeCategoriesSection
 *
 * "Shop by category": framed product tiles, a grid of three columns on
 * phones and tablets and a single row of five from lg.
 */

import { useTranslations } from "next-intl";
import { List } from "@/features/ui/list";
import { HOME_CATEGORY_TILES } from "@/features/homepage/lib/constants/marketplaceSections";
import { HomeSectionHeader } from "../../components/HomeSectionHeader";
import { CategoryTile } from "./CategoryTile";

export function HomeCategoriesSection() {
  const t = useTranslations("home.categories");

  return (
    <section aria-labelledby="home-categories-title" className="px-4 py-20 sm:px-6 lg:px-12">
      <div className="mx-auto max-w-screen-2xl">
        <HomeSectionHeader id="home-categories-title" title={t("title")} className="mb-10" />
        <List className="grid grid-cols-3 gap-3 sm:gap-6 lg:grid-cols-5">
          {HOME_CATEGORY_TILES.map((category) => (
            <li key={category.id}>
              <CategoryTile href={category.href} src={category.src} label={t(`items.${category.id}`)} />
            </li>
          ))}
        </List>
      </div>
    </section>
  );
}
