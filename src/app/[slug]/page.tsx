import { notFound } from "next/navigation";
import { cities, cityPath, isTypeIndexable, productPage, types } from "@/lib/content";
import { href } from "@/lib/paths";
import { ProductPage } from "@/components/ProductPage";
import { LEGACY_CITY_IDS } from "@/lib/legacy-cities";
import { absolute, pageMeta } from "@/lib/seo";

/**
 * Верхний уровень: страницы продуктов (/ipoteka/) и старые адреса городов (/kazan/ → /potrebitelskiy/kazan/).
 * Два разных динамических сегмента на одном уровне Next.js не поддерживает, поэтому один маршрут.
 * Городские версии продуктов — в [slug]/[city]/.
 */
type P = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export function generateStaticParams() {
  const clash = cities.filter((c) => types.some((x) => x.slug === c.id));
  if (clash.length) throw new Error("id города совпадает со slug продукта: " + clash.map((c) => c.id).join(", "));
  return [...types.map((x) => ({ slug: x.slug })), ...cities.filter((c) => LEGACY_CITY_IDS.has(c.id)).map((c) => ({ slug: c.id }))];
}
export async function generateMetadata({ params }: P) {
  const prm = await params;
  const ty = types.find((x) => x.slug === prm.slug);
  if (!ty) {
    const c = cities.find((x) => x.id === prm.slug);
    if (!c) return {};
    return { title: "Страница переехала", robots: { index: false, follow: true }, alternates: { canonical: absolute(cityPath(c)) } };
  }
  const pg = productPage(ty.id);
  return pageMeta({ title: pg.seoTitle, description: pg.description, path: "/" + ty.slug + "/", indexable: isTypeIndexable(ty.id) });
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
  return <ProductPage ty={ty} />;
}
