import { types } from "@/lib/content";
import { asset, href } from "@/lib/paths";

const PLUS = <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>;

/** Набор услуг по порядку. type — id вида продукта; без type плитка ведёт на каталог банков. */
const SERVICES: { type?: string; title: string; sub: string; img: string; to?: string }[] = [
  { type: "cash", title: "Кредит наличными", sub: "Сравните условия банков", img: "img/os-cash.webp" },
  { type: "mortgage", title: "Ипотека", sub: "Новостройки и вторичка", img: "img/os-mortgage.webp" },
  { type: "auto", title: "Автокредит", sub: "Новые и с пробегом", img: "img/os-auto.webp" },
  { type: "debit", title: "Дебетовые карты", sub: "Кэшбэк и обслуживание", img: "img/os-debit.webp" },
  { title: "Счёт для бизнеса", sub: "Банки для ИП и ООО", img: "img/os-business.webp", to: "/banki/" },
  { type: "pledge", title: "Кредит под залог недвижимости", sub: "Под залог квартиры или дома", img: "img/os-pledge.webp" },
];

/** Плитки «Другие услуги» в конце страницы продукта; текущий продукт исключается. */
export function OtherServices({ currentType }: { currentType: string }) {
  const items = SERVICES.filter((s) => !s.type || s.type !== currentType).map((s) => {
    const ty = s.type ? types.find((x) => x.id === s.type) : undefined;
    return { ...s, to: s.type ? (ty ? href("/kredity/" + ty.slug + "/") : null) : href(s.to!) };
  }).filter((s): s is typeof s & { to: string } => !!s.to);
  const five = items.length === 5;
  return (
    <section className="sec wrap os" aria-labelledby="os-h">
      <div className="os-panel">
      <h2 id="os-h" className="os-h">Другие услуги в вашем городе</h2>
      <div className={"os-grid" + (five ? " os-5" : " os-6")}>
        {items.map((x, i) => (
          <a key={x.title} href={x.to} className={"tile os-tile" + (five && i === 0 ? " big" : "")} data-type={x.type}>
            <div>
              <div className="t">{x.title}</div>
              <div className="s">{x.sub}</div>
            </div>
            <span className="tile-plus" aria-hidden="true">{PLUS}</span>
            <img src={asset(x.img)} alt="" loading="lazy" />
          </a>
        ))}
      </div>
      </div>
    </section>
  );
}
