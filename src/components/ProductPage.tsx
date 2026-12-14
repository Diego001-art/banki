import type { City, ProductType } from "@/lib/schemas";
import { cityUrlSlug, productPage } from "@/lib/content";
import { Breadcrumbs } from "./Breadcrumbs";
import { ProductHero } from "./Hero";
import { CardStats } from "./CardStats";
import { MortgageStats } from "./MortgageStats";
import { LoansStats } from "./LoansStats";
import { DepositsStats } from "./DepositsStats";
import { DebitStats } from "./DebitStats";
import { CityMap } from "./CityMap";
import { CitySeo } from "./CitySeo";
import { Offers } from "./Offers";
import { QuickCalc } from "./QuickCalc";
import { OtherServices } from "./OtherServices";
import { Faq } from "./PageText";
import { Shell } from "./Shell";
import { defaultCity } from "./Header";

/**
 * Страница продукта. Без city — базовая версия для Москвы (/ipoteka/): посетителя из другого города
 * скрипт переводит на городской адрес. С city — городская версия (/ipoteka/kazan/), целиком собранная для этого города.
 */
export function ProductPage({ ty, city }: { ty: ProductType; city?: City }) {
  const pg = productPage(ty.id);
  const c = city ?? defaultCity();
  const citySlug = city ? cityUrlSlug(city) : undefined;
  const v = { city: c.nameIn, cityName: c.name };
  const self = "/" + ty.slug + "/" + (citySlug ? citySlug + "/" : "");
  return (
    <Shell cityName={c.name} cityId={citySlug ? c.id : undefined} citySlug={citySlug}>
      <ProductHero crumbs={<Breadcrumbs items={[{ name: "Главная", path: "/" }, { name: ty.name, path: self }]} />} title={pg.h1} cityId={c.id} cityIn={c.nameIn} banner={c.banner} text={pg.lead} ctaHref="#offers" ctaText={ty.id === "card" || ty.id === "debit" ? "Смотреть карты" : ty.id === "deposit" ? "Смотреть вклады" : ty.id === "micro" ? "Смотреть микрозаймы" : "Смотреть предложения"} deckProd={ty.id === "debit" ? "Дебетовая карта" : ty.one} deckVariant={ty.id === "auto" ? "cars" : undefined} />
      <main>
        <Offers bare cityId={c.id} type={ty.id} title={<>{ty.name} в&nbsp;<span data-city="loc" suppressHydrationWarning>{c.nameIn}</span></>} />
        {["debit", "deposit", "business"].includes(ty.id) ? null : <QuickCalc type={ty.id} />}
        <OtherServices currentType={ty.id} citySlug={citySlug} />
        {pg.seo ? <CitySeo h2={pg.seo.h2} text={pg.seo.text} v={v} cityName={c.name} banner={c.banner} cityId={c.id} /> : null}
        {ty.id === "card" ? <CardStats regionId={c.regionId} typeSlug={ty.slug} /> : null}
        {ty.id === "mortgage" ? <MortgageStats regionId={c.regionId} typeSlug={ty.slug} /> : null}
        {["cash", "micro", "pledge"].includes(ty.id) ? <LoansStats regionId={c.regionId} typeSlug={ty.slug} /> : null}
        {ty.id === "deposit" ? <DepositsStats regionId={c.regionId} typeSlug={ty.slug} /> : null}
        {ty.id === "debit" ? <DebitStats regionId={c.regionId} typeSlug={ty.slug} /> : null}
        <CityMap cityName={c.name} cityIn={c.nameIn} center={c.center} />
        <Faq items={pg.faq} v={v} live title={pg.faqTitle ?? "Частые вопросы"} city={{ id: c.id, name: c.name, banner: c.banner }} />
      </main>
    </Shell>
  );
}

/** Метаданные городской версии: город в title и description. */
export function cityProductMeta(ty: ProductType, c: City) {
  const pg = productPage(ty.id);
  const tail = pg.seoTitle.split(" — ").slice(1);
  const title = pg.h1 + " в " + c.nameIn + (tail.length ? " — " + tail.join(" — ") : "");
  const description = pg.description + " Предложения банков в " + c.nameIn + ".";
  return { title, description };
}
