import { Breadcrumbs } from "@/components/Breadcrumbs";
import { defaultCity } from "@/components/Header";
import { PageHero } from "@/components/Hero";
import { OtherServices } from "@/components/OtherServices";
import { Shell } from "@/components/Shell";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({ title: "Микрозаймы", description: "Раздел готовится. Скоро здесь появится сравнение микрозаймов МФО.", path: "/mikrozaymy/", indexable: false });

export default function Page() {
  return (
    <Shell cityName={defaultCity().name}>
      <PageHero crumbs={<Breadcrumbs items={[{ name: "Главная", path: "/" }, { name: "Микрозаймы", path: "/mikrozaymy/" }]} />} title="Микрозаймы" text="Раздел готовится. Скоро здесь появится сравнение микрозаймов МФО." />
      <main>
        <OtherServices currentType="" />
      </main>
    </Shell>
  );
}
