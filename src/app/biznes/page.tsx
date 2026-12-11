import { Breadcrumbs } from "@/components/Breadcrumbs";
import { defaultCity } from "@/components/Header";
import { PageHero } from "@/components/Hero";
import { OtherServices } from "@/components/OtherServices";
import { Shell } from "@/components/Shell";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({ title: "Услуги для бизнеса", description: "Раздел готовится. Скоро здесь появится сравнение расчётных счетов и услуг банков для ИП и ООО.", path: "/biznes/", indexable: false });

export default function Page() {
  return (
    <Shell cityName={defaultCity().name}>
      <PageHero crumbs={<Breadcrumbs items={[{ name: "Главная", path: "/" }, { name: "Услуги для бизнеса", path: "/biznes/" }]} />} title="Услуги для бизнеса" text="Раздел готовится. Скоро здесь появится сравнение расчётных счетов и услуг банков для ИП и ООО." />
      <main>
        <OtherServices currentType="" />
      </main>
    </Shell>
  );
}
