import { t, types } from "@/lib/content";
import { asset, typeHref } from "@/lib/paths";

const ORDER = ["cash", "card", "mortgage", "auto", "debit", "deposit", "micro", "pledge"];

/** Плитки «Другие услуги» в конце страницы продукта; разметка и стили — как у блока Tiles. Текущий продукт исключается. */
export function OtherServices({ currentType, citySlug }: { currentType: string; citySlug?: string }) {
  // Сетка рассчитана на 7 плиток (большая + 6): на страницах вне ORDER лишнюю отбрасываем.
  const items = ORDER.filter((id) => id !== currentType).slice(0, 7)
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
            <a key={id} href={typeHref(ty.slug, citySlug)} className={"tile" + (big ? " big" : "")} data-type={id} data-type-link={ty.slug}>
              {big ? <div>{title}{sub}</div> : <>{title}{sub}</>}
              {big ? <span className="pill pill-ink">{t("tiles.cash.btn")}</span> : null}
              <img src={asset("img/os-" + id + ".webp")} alt="" loading="lazy" />
            </a>
          );
        })}
      </div>
    </section>
  );
}
