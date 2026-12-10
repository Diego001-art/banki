import { t, types } from "@/lib/content";
import { asset, href } from "@/lib/paths";

const ORDER = ["cash", "card", "mortgage", "auto", "refi", "debit", "pledge"];

/** Плитки «Другие услуги» в конце страницы продукта; разметка и стили — как у блока Tiles. Текущий продукт исключается. */
export function OtherServices({ currentType }: { currentType: string }) {
  const items = ORDER.filter((id) => id !== currentType)
    .map((id) => ({ id, ty: types.find((x) => x.id === id) }))
    .filter((x): x is { id: string; ty: NonNullable<typeof x.ty> } => !!x.ty);
  return (
    <section className="sec wrap os" aria-labelledby="os-h">
      <div className="tiles-head"><h2 id="os-h">Другие услуги в вашем городе</h2></div>
      <div className="tiles">
        {items.map(({ id, ty }, i) => {
          const big = i === 0;
          const title = <div className="t">{t("tiles." + id + ".t")}</div>;
          const sub = <div className="s">{t("tiles." + id + ".s")}</div>;
          return (
            <a key={id} href={href("/kredity/" + ty.slug + "/")} className={"tile" + (big ? " big" : "")} data-type={id}>
              {big ? <div>{title}{sub}</div> : <>{title}{sub}</>}
              {big ? <span className="pill pill-ink">{t("tiles.cash.btn")}</span> : null}
              <img src={asset(t("tiles." + id + ".img"))} alt="" loading="lazy" />
            </a>
          );
        })}
        <a href={href("/banki/")} className="tile">
          <div className="t">Счёт для бизнеса</div>
          <div className="s">Банки для ИП и ООО</div>
          <img src={asset("img/tile-business.webp")} alt="" loading="lazy" />
        </a>
      </div>
    </section>
  );
}
