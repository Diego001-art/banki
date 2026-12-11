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
export function generateStaticParams() {
  return types.map((x) => ({ type: x.slug }));
}
export async function generateMetadata({ params }: P) {
  const prm = await params;
  const ty = types.find((x) => x.slug === prm.type);
  if (!ty) return {};
  return { title: "Страница переехала", robots: { index: false, follow: true }, alternates: { canonical: absolute("/" + ty.slug + "/") } };
}
export default async function TypeRedirect({ params }: P) {
  const prm = await params;
  const ty = types.find((x) => x.slug === prm.type);
  if (!ty) notFound();
  const to = href("/" + ty.slug + "/");
  return (
    <main className="redir">
      <meta httpEquiv="refresh" content={"0; url=" + to} />
      <p>Страница переехала: <a href={to}>{ty.name}</a></p>
    </main>
  );
}
