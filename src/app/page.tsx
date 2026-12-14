import { HomeAbout, HomeBanks, HomeDash, HomeGuide, HomeHelp, HomeHero, HomeSafety, HomeStrip, homeCityUrl } from "@/components/Home";
import { CityMap } from "@/components/CityMap";
import { Shell } from "@/components/Shell";
import { defaultCity } from "@/components/Header";
import { absolute, pageMeta } from "@/lib/seo";
import { JsonLd } from "@/components/JsonLd";
import { site } from "@/lib/content";

export const metadata = pageMeta({
  title: "cashsoft.ru — кредиты банков России: сравнение условий по городам",
  description: "Сравните опубликованные условия кредитов, карт и ипотеки банков в вашем городе и перейдите на официальный сайт кредитора.",
  path: "/",
});

/**
 * Структура главной повторяет главную Сравни.ру: первый экран с вкладками и плитками →
 * полоса доверия → ставки, калькулятор и сервисы → помогаем разобраться → банки →
 * гид → о сервисе → безопасность → часто ищут.
 */
export default function Home() {
  const c = defaultCity();
  return (
    <Shell cityName={c.name}>
      <HomeHero cityId={c.id} cityName={c.name} cityIn={c.nameIn} banner={c.banner} cityUrl={homeCityUrl(c)} />
      <main>
        <HomeStrip />
        <HomeDash />
        <HomeHelp />
        <HomeBanks />
        <HomeGuide />
        <HomeAbout />
        <HomeSafety />
        <CityMap cityName={c.name} cityIn={c.nameIn} center={c.center} />
      </main>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "WebSite", name: site.siteName, url: absolute("/") }} />
    </Shell>
  );
}
