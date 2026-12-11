import { notFound } from "next/navigation";
import { cities, cityPath } from "@/lib/content";
import { href } from "@/lib/paths";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { ProductHero } from "@/components/Hero";
import { CardStats } from "@/components/CardStats";
import { MortgageStats } from "@/components/MortgageStats";
import { LoansStats } from "@/components/LoansStats";
import { DepositsStats } from "@/components/DepositsStats";
import { DebitStats } from "@/components/DebitStats";
import { CityMap } from "@/components/CityMap";
import { CitySeo } from "@/components/CitySeo";
import { Offers } from "@/components/Offers";
import { QuickCalc } from "@/components/QuickCalc";
import { OtherServices } from "@/components/OtherServices";
import { CatalogData } from "@/components/Sections";
import { Shell } from "@/components/Shell";
import { defaultCity } from "@/components/Header";
import { productPage, publishedProducts, types } from "@/lib/content";
import { absolute, pageMeta } from "@/lib/seo";

/**
 * Верхний уровень: страницы продуктов (/ipoteka/) и старые адреса городов (/kazan/ → /goroda/...).
 * Два разных динамических сегмента на одном уровне Next.js не поддерживает, поэтому один маршрут.
 */
type P = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export function generateStaticParams() {
  const clash = cities.filter((c) => types.some((x) => x.slug === c.id));
  if (clash.length) throw new Error("id города совпадает со slug продукта: " + clash.map((c) => c.id).join(", "));
  return [...types.map((x) => ({ slug: x.slug })), ...cities.map((c) => ({ slug: c.id }))];
}
/** Страница вида продукта индексируется только при достаточном числе проверенных предложений. */
const MIN_OFFERS = 3;
export async function generateMetadata({ params }: P) {
  const prm = await params;
  const ty = types.find((x) => x.slug === prm.slug);
  if (!ty) {
    const c = cities.find((x) => x.id === prm.slug);
    if (!c) return {};
    return { title: "Страница переехала", robots: { index: false, follow: true }, alternates: { canonical: absolute(cityPath(c)) } };
  }
  const pg = productPage(ty.id);
  const n = publishedProducts.filter((p) => p.productType === ty.id).length;
  return pageMeta({ title: pg.seoTitle, description: pg.description, path: "/" + ty.slug + "/", indexable: n >= MIN_OFFERS });
}

export default async function TypePage({ params }: P) {
  const prm = await params;
  const ty = types.find((x) => x.slug === prm.slug);
  if (!ty) {
    const city = cities.find((x) => x.id === prm.slug);
    if (!city) notFound();
    // Старые адреса городов: GitHub Pages не умеет 301, поэтому статическая страница с meta refresh.
    const to = href(cityPath(city));
    return (
      <main className="redir">
        <meta httpEquiv="refresh" content={"0; url=" + to} />
        <p>Страница переехала: <a href={to}>Кредиты в {city.nameIn}</a></p>
      </main>
    );
  }
  const pg = productPage(ty.id);
  const c = defaultCity();
  const v = { city: c.nameIn, cityName: c.name };
  return (
    <Shell cityName={c.name}>
      <ProductHero crumbs={<Breadcrumbs items={[{ name: "Главная", path: "/" }, { name: ty.name, path: "/" + ty.slug + "/" }]} />} title={pg.h1} cityId={c.id} cityIn={c.nameIn} banner={c.banner} text={pg.lead} ctaHref="#offers" ctaText={ty.id === "card" || ty.id === "debit" ? "Смотреть карты" : ty.id === "deposit" ? "Смотреть вклады" : ty.id === "micro" ? "Смотреть микрозаймы" : "Смотреть предложения"} deckProd={ty.id === "debit" ? "Дебетовая карта" : ty.one} deckVariant={ty.id === "auto" ? "cars" : undefined} />
      <main>
        <Offers bare cityId={c.id} type={ty.id} title={<>{ty.name} в&nbsp;<span data-city="loc" suppressHydrationWarning>{c.nameIn}</span></>} />
        {["debit", "deposit", "business"].includes(ty.id) ? null : <QuickCalc type={ty.id} />}
        <OtherServices currentType={ty.id} />
        {pg.seo ? <CitySeo h2={pg.seo.h2} text={pg.seo.text} v={v} cityName={c.name} banner={c.banner} cityId={c.id} /> : null}
        {ty.id === "card" ? <CardStats regionId={c.regionId} /> : null}
        {ty.id === "mortgage" ? <MortgageStats regionId={c.regionId} /> : null}
        {ty.id === "cash" ? <LoansStats regionId={c.regionId} /> : null}
        {ty.id === "deposit" ? <DepositsStats regionId={c.regionId} /> : null}
        {ty.id === "debit" ? <DebitStats regionId={c.regionId} /> : null}
        <CityMap cityName={c.name} cityIn={c.nameIn} center={c.center} />
      </main>
      <CatalogData />
    </Shell>
  );
}
