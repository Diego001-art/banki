import { href } from "@/lib/paths";
import { pageMeta } from "@/lib/seo";

// Каталога банков нет: страница ведёт на главную, профили банков остаются на /banki/<slug>/.
export const metadata = pageMeta({ title: "Главная", description: "Переход на главную страницу.", path: "/", indexable: false });

export default function Redirect() {
  return (
    <>
      <meta httpEquiv="refresh" content={"0;url=" + href("/")} />
      <main className="wrap" style={{ padding: "64px 0", textAlign: "center" }}>
        <p>Страница перенесена. <a href={href("/")}>Перейти на главную</a></p>
      </main>
    </>
  );
}
