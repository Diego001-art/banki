import { notFound } from "next/navigation";
import { cityUrlSlug, isTypeIndexable, liveCities, servicePath, types } from "@/lib/content";
import { ProductPage, cityProductMeta } from "@/components/ProductPage";
import { pageMeta } from "@/lib/seo";

/**
 * Городская версия страницы продукта: /<вид>/<город>/. У Москвы своего адреса нет — это базовая страница /<вид>/.
 * Индексируется по тому же правилу, что и базовая страница вида.
 */
type P = { params: Promise<{ slug: string; city: string }> };
export const dynamicParams = false;

const withUrl = liveCities.filter((c) => cityUrlSlug(c));
export function generateStaticParams() {
  return types.flatMap((ty) => withUrl.map((c) => ({ slug: ty.slug, city: c.slug })));
}
function find(slug: string, city: string) {
  const ty = types.find((x) => x.slug === slug);
  const c = withUrl.find((x) => x.slug === city);
  return ty && c ? { ty, c } : null;
}

export async function generateMetadata({ params }: P) {
  const prm = await params;
  const f = find(prm.slug, prm.city);
  if (!f) return {};
  return pageMeta({ ...cityProductMeta(f.ty, f.c), path: servicePath(f.ty.slug, f.c), indexable: isTypeIndexable(f.ty.id) });
}

export default async function CityProductPage({ params }: P) {
  const prm = await params;
  const f = find(prm.slug, prm.city);
  if (!f) notFound();
  return <ProductPage ty={f.ty} city={f.c} />;
}
