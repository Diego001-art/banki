import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { ProductHero } from "@/components/Hero";
import { CitySeo } from "@/components/CitySeo";
import { Offers } from "@/components/Offers";
import { QuickCalc } from "@/components/QuickCalc";
import { OtherServices } from "@/components/OtherServices";
import { CatalogData } from "@/components/Sections";
import { Shell } from "@/components/Shell";
import { defaultCity } from "@/components/Header";
import { productPage, publishedProducts, types } from "@/lib/content";
import { pageMeta } from "@/lib/seo";

type P = { params: Promise<{ type: string }> };
export const dynamicParams = false;
export function generateStaticParams() {
  return types.map((x) => ({ type: x.slug }));
}
/** Страница вида продукта индексируется только при достаточном числе проверенных предложений. */
const MIN_OFFERS = 3;
export async function generateMetadata({ params }: P) {
  const prm = await params;
  const ty = types.find((x) => x.slug === prm.type);
  if (!ty) return {};
  const pg = productPage(ty.id);
  const n = publishedProducts.filter((p) => p.productType === ty.id).length;
  return pageMeta({ title: pg.seoTitle, description: pg.description, path: "/kredity/" + ty.slug + "/", indexable: n >= MIN_OFFERS });
}

export default async function TypePage({ params }: P) {
  const prm = await params;
  const ty = types.find((x) => x.slug === prm.type);
  if (!ty) notFound();
  const pg = productPage(ty.id);
  const c = defaultCity();
  const v = { city: c.nameIn, cityName: c.name };
  return (
    <Shell cityName={c.name}>
      <ProductHero crumbs={<Breadcrumbs items={[{ name: "Главная", path: "/" }, { name: ty.name, path: "/kredity/" + ty.slug + "/" }]} />} title={pg.h1} cityId={c.id} cityIn={c.nameIn} banner={c.banner} text={pg.lead} ctaHref="#offers" ctaText={ty.id === "card" || ty.id === "debit" ? "Смотреть карты" : "Смотреть предложения"} deckProd={ty.id === "debit" ? "Дебетовая карта" : ty.one} />
      <main>
        <Offers bare cityId={c.id} type={ty.id} title={<>{ty.name} в&nbsp;<span data-city="loc" suppressHydrationWarning>{c.nameIn}</span></>} />
        {ty.id === "debit" ? null : <QuickCalc type={ty.id} />}
        <OtherServices currentType={ty.id} />
        {pg.seo ? <CitySeo h2={pg.seo.h2} text={pg.seo.text} v={v} cityName={c.name} banner={c.banner} cityId={c.id} /> : null}
      </main>
      <CatalogData />
    </Shell>
  );
}
