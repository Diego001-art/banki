import { notFound } from "next/navigation";
import { cityPath, liveCities, regionOf } from "@/lib/content";
import { href } from "@/lib/paths";
import { absolute } from "@/lib/seo";
import { LEGACY_CITY_IDS } from "@/lib/legacy-cities";

/** Старые адреса /goroda/<регион>/<город>/ → /potrebitelskiy/<город>/ (Москва → /potrebitelskiy/). Статическая страница с meta refresh. */
type P = { params: Promise<{ region: string; city: string }> };
export const dynamicParams = false;

export function generateStaticParams() {
  return liveCities.filter((c) => LEGACY_CITY_IDS.has(c.id)).map((c) => ({ region: regionOf(c).slug, city: c.slug }));
}
const find = (region: string, city: string) => liveCities.find((c) => c.slug === city && regionOf(c).slug === region);

export async function generateMetadata({ params }: P) {
  const prm = await params;
  const c = find(prm.region, prm.city);
  if (!c) return {};
  return { title: "Страница переехала", robots: { index: false, follow: true }, alternates: { canonical: absolute(cityPath(c)) } };
}
export default async function CityRedirect({ params }: P) {
  const prm = await params;
  const c = find(prm.region, prm.city);
  if (!c) notFound();
  const to = href(cityPath(c));
  return (
    <main className="redir">
      <meta httpEquiv="refresh" content={"0; url=" + to} />
      <p>Страница переехала: <a href={to}>Кредиты в {c.nameIn}</a></p>
    </main>
  );
}
