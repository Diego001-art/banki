import { href } from "@/lib/paths";
import { pageMeta } from "@/lib/seo";

const TARGET = "/kredity/potrebitelskiy/";

// Промежуточной страницы каталога нет: людей ведём сразу на «Кредит наличными».
export const metadata = pageMeta({ title: "Кредит наличными", description: "Переход на страницу кредита наличными.", path: TARGET, indexable: false });

export default function Redirect() {
  return (
    <>
      <meta httpEquiv="refresh" content={"0;url=" + href(TARGET)} />
      <main className="wrap" style={{ padding: "64px 0", textAlign: "center" }}>
        <p>Страница перенесена. <a href={href(TARGET)}>Перейти</a></p>
      </main>
    </>
  );
}
