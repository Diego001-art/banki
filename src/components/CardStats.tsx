import fs from "node:fs";
import path from "node:path";
import { regions } from "@/lib/content";
import { cityLinks as cityLinksOf } from "@/lib/stats-fmt";
import { dataUrl } from "@/lib/data-url";

/**
 * «Кредитные карты: статистика по региону»: только числа из data/stats/credit-cards.json (Банк России).
 * Первое значение считается при сборке для города по умолчанию; при смене города
 * public/js/site.js берёт данные всех регионов из статического файла site-data/stats-cc.json и пересчитывает блок (счётчик и шкалы).
 * Формат чисел здесь и в site.js (ccFmt*) должен совпадать.
 */
type Reg = { cbrName: string; total: number; credit: number; active: number; credit0: number };
type Stats = {
  unit: string; dateLabel: string; sources: { name: string; url: string }[];
  russia: { total: number; credit: number; active: number; credit0: number };
  regions: Record<string, Reg>;
};
const stats: Stats = JSON.parse(fs.readFileSync(path.join(process.cwd(), "data/stats/credit-cards.json"), "utf8"));

const NB = " ";
const dec = (n: number, d = 1) => n.toFixed(d).replace(".", ",");
export const fmtCount = (k: number) => (k >= 1000 ? dec(k / 1000) + NB + "млн" : Math.round(k) + NB + "тыс.");
export const fmtPct = (p: number) => (p > 0 && p < 0.1 ? "менее 0,1" : dec(p)) + "%";
const yoyOf = (r: Reg) => (r.credit0 > 0 ? ((r.credit / r.credit0) - 1) * 100 : null);
const fmtYoy = (y: number) => (y >= 0 ? "+" : "−") + dec(Math.abs(y)) + "%" + NB + "за" + NB + "год";

/** Числа всех регионов для браузера: файл site-data/stats-cc.json (города региона и город→регион скрипт берёт из каталога). */
export const ccClient = () => ({
  ru: { sc: (stats.russia.credit / stats.russia.total) * 100, ac: (stats.russia.active / stats.russia.credit) * 100 },
  d: stats.dateLabel,
  r: Object.fromEntries(regions.filter((x) => stats.regions[x.id]).map((x) => {
    const s = stats.regions[x.id];
    return [x.id, { n: x.name, t: s.total, c: s.credit, a: s.active, p: s.credit0, rc: stats.russia.credit }];
  })),
});

export function CardStats({ regionId, typeSlug }: { regionId: string; typeSlug: string }) {
  const r = stats.regions[regionId];
  const reg = regions.find((x) => x.id === regionId);
  if (!r || !reg) return null;
  const R = stats.russia;
  const shareC = (r.credit / r.total) * 100, shareR = (R.credit / R.total) * 100;
  const actC = r.credit > 0 ? (r.active / r.credit) * 100 : 0, actR = (R.active / R.credit) * 100;
  const y = yoyOf(r);
  const inRu = (r.credit / R.credit) * 100;
  const links = cityLinksOf(regionId, typeSlug);
  return (
    <section className="sec wrap ccs" id="ccStatsBlock" aria-label="Кредитные карты: статистика по региону" data-region={regionId} data-slug={typeSlug} data-src={dataUrl("stats-cc", ccClient())}>
      <div className="ccs-card">
        <div className="ccs-head">
          <h2>Кредитные карты: статистика по региону</h2>
          <p className="ccs-sub"><span data-cc="region">{reg.name}</span> · данные Банка России <span data-cc="date">{stats.dateLabel}</span></p>
        </div>
        <div className="ccs-grid">
          <div className="ccs-main">
            <p className="label">Кредитных карт в регионе</p>
            <div className="ccs-big" data-cc="big" data-to={r.credit}>{fmtCount(r.credit)}</div>
            <p className={"ccs-yoy" + (y === null ? " is-hide" : y >= 0 ? " is-up" : " is-down")} data-cc="yoy">
              {y !== null ? <><span className="ccs-arrow" aria-hidden="true">{y >= 0 ? "▲" : "▼"}</span> <span data-cc="yoyt">{fmtYoy(y)}</span></> : null}
            </p>
            <p className="ccs-share">Доля региона в кредитных картах России: <b data-cc="inru">{fmtPct(inRu)}</b></p>
          </div>
          <div className="ccs-scales">
            <div className="ccs-scale" data-cc="sc1" data-to={shareC} data-avg={shareR}>
              <div className="ccs-row"><span>Доля кредитных карт среди всех платёжных карт региона</span><b data-cc="v">{fmtPct(shareC)}</b></div>
              <div className="ccs-track"><i className="ccs-fill" style={{ width: shareC + "%" }} /><i className="ccs-mark" style={{ left: shareR + "%" }} /></div>
              <p className="ccs-avg">в среднем по России <span data-cc="avg">{fmtPct(shareR)}</span></p>
            </div>
            <div className="ccs-scale" data-cc="sc2" data-to={actC} data-avg={actR}>
              <div className="ccs-row"><span>Кредитные карты, которыми пользовались с начала 2026 года</span><b data-cc="v">{fmtPct(actC)}</b></div>
              <div className="ccs-track"><i className="ccs-fill" style={{ width: actC + "%" }} /><i className="ccs-mark" style={{ left: actR + "%" }} /></div>
              <p className="ccs-avg">в среднем по России <span data-cc="avg">{fmtPct(actR)}</span></p>
            </div>
          </div>
        </div>
        <p className="ccs-cities" data-cc="cities" hidden={links.length === 0}>
          {links.length ? <>Регион включает города на сайте: {links.map(([n, u], i) => <span key={u}>{i ? ", " : ""}<a href={u}>{n}</a></span>)}</> : null}
        </p>
        <div className="ccs-foot">
          <p>Источник: {stats.sources.map(({ name, url }, i) => <span key={url}>{i ? "; " : ""}<a href={url} target="_blank" rel="noopener">{name}</a></span>)}</p>
          <p className="ccs-note">Количество карт — по данным отчётности кредитных организаций в территориальном разрезе. Тыс. шт. округлены.</p>
        </div>
      </div>
    </section>
  );
}
