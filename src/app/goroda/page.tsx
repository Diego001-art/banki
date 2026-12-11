import { href } from "@/lib/paths";
import { absolute } from "@/lib/seo";

/** Страница городов удалена: города выбираются в шапке, адреса услуг — /<вид>/<город>/. GitHub Pages не умеет 301, поэтому meta refresh. */
export const metadata = { title: "Страница переехала", robots: { index: false, follow: true }, alternates: { canonical: absolute("/") } };

export default function CitiesRedirect() {
  const to = href("/");
  return (
    <main className="redir">
      <meta httpEquiv="refresh" content={"0; url=" + to} />
      <p>Страница переехала: <a href={to}>на главную</a></p>
    </main>
  );
}
