import type { ReactNode } from "react";
import { Header } from "./Header";
import { Footer } from "./Footer";

/**
 * Шапка + содержимое + подвал. Каталог для скрипта — не в странице, а в файле site-data/catalog.json (см. layout.tsx). data-city/data-type читает скрипт страницы.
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
    </>
  );
}
