import { notFound } from "next/navigation";
import { types } from "@/lib/content";
import { href } from "@/lib/paths";
import { absolute } from "@/lib/seo";

/**
 * Старые адреса /kredity/<вид>/ → /<вид>/.
 * GitHub Pages не умеет 301, поэтому статическая страница с canonical и meta refresh.
 */
type P = { params: Promise<{ type: string }> };
export const dynamicParams = false;
/** Удалённые разделы: старый адрес → страница, куда они переехали. */
const REMOVED: Record<string, { to: string; name: string }> = {
  refinansirovanie: { to: "/potrebitelskiy/", name: "Кредит наличными" },
};
const target = (slug: string) => {
  const ty = types.find((x) => x.slug === slug);
  return ty ? { to: "/" + ty.slug + "/", name: ty.name } : REMOVED[slug];
};
export function generateStaticParams() {
  return [...types.map((x) => ({ type: x.slug })), ...Object.keys(REMOVED).map((type) => ({ type }))];
}
export async function generateMetadata({ params }: P) {
  const prm = await params;
  const tg = target(prm.type);
  if (!tg) return {};
  return { title: "Страница переехала", robots: { index: false, follow: true }, alternates: { canonical: absolute(tg.to) } };
}
export default async function TypeRedirect({ params }: P) {
  const prm = await params;
  const tg = target(prm.type);
  if (!tg) notFound();
  const to = href(tg.to);
  return (
    <main className="redir">
      <meta httpEquiv="refresh" content={"0; url=" + to} />
      <p>Страница переехала: <a href={to}>{tg.name}</a></p>
    </main>
  );
}
