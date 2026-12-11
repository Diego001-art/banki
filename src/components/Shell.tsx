import type { ReactNode } from "react";
import { Header } from "./Header";
import { Footer } from "./Footer";
import { CatalogData } from "./Sections";

/**
 * Шапка + содержимое + подвал + каталог для скрипта. data-city/data-type читает скрипт страницы.
 * citySlug задан на городских версиях услуг (/ipoteka/kazan/): ссылки на услуги в шапке и подвале ведут в тот же город.
 */
export function Shell({ cityName, cityId, citySlug, children }: { cityName: string; cityId?: string; citySlug?: string; children: ReactNode }) {
  return (
    <>
      <div id="page" data-city={cityId}>
        <Header cityName={cityName} citySlug={citySlug} />
        {children}
      </div>
      <Footer citySlug={citySlug} />
      <CatalogData />
    </>
  );
}
