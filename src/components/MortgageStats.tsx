import fs from "node:fs";
import path from "node:path";
import { cities, cityPath, regions } from "@/lib/content";
import { href } from "@/lib/paths";

/**
 * «Ипотека: статистика по региону»: только числа из data/stats/mortgage.json (Банк России).
 * Первое значение считается при сборке для города по умолчанию; при смене города
 * public/js/site.js (statsBlock) берёт данные всех регионов из <script id="mtStats"> и пересчитывает блок.
 * Формат чисел здесь и в site.js (stDec/stInt/stFix) должен совпадать.
 */
type Reg = {
  cbrName: string; monthCount: number; monthVolume: number; ytdCount: number; ytdVolume: number;
  prevCount: number; prevVolume: number; rate: number; termMonths: number; debt: number; overdue: number;
};
type Stats = {
  monthLabel: string; ytdLabel: string; prevLabel: string; debtDateLabel: string; notes: string;
  sources: { name: string; url: string }[]; russia: Reg; regions: Record<string, Reg>;
};
const stats: Stats = JSON.parse(fs.readFileSync(path.join(process.cwd(), "data/stats/mortgage.json"), "utf8"));

/** Шкалы: верхняя граница, % / лет / %. */
const MAX = [20, 30, 5];
/** Склонённые под ytdLabel/prevLabel подписи (меняются вместе с периодом данных). */
const YOY_TAIL = "к январю–октябрю 2025";
const AVG_MONTH = "Средний кредит в октябре";

const NB = "\u00a0";
const dec = (n: number, d = 1) => n.toFixed(d).replace(".", ",");
const intFmt = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, NB);
const fix = (n: number, d: number) => { const [i, f] = n.toFixed(d).split("."); return intFmt(+i) + (f ? "," + f : ""); };
const pct1 = (p: number) => (p > 0 && p < 0.1 ? "менее 0,1" : dec(p)) + "%";
const yoyOf = (r: Reg) => (r.prevCount > 0 ? (r.ytdCount / r.prevCount - 1) * 100 : null);
const yoyTxt = (y: number) => (y >= 0 ? "+" : "−") + dec(Math.abs(y)) + "%" + NB + YOY_TAIL.replace(/ /g, NB);
const odOf = (r: Reg) => (r.debt > 0 ? (r.overdue / r.debt) * 100 : 0);
const w = (v: number, max: number) => Math.min(100, (v / max) * 100);

export function MortgageStats({ regionId }: { regionId: string }) {
  const r = stats.regions[regionId];
  const reg = regions.find((x) => x.id === regionId);
  if (!r || !reg) return null;
  const R = stats.russia;
  const y = yoyOf(r);
  const cityLinks = (rid: string) => cities.filter((c) => c.regionId === rid).map((c) => [c.name, href(cityPath(c))] as [string, string]);
  const client = {
    max: MAX, yoyTail: YOY_TAIL.replace(/ /g, NB), ru: { yc: R.ytdCount },
    r: Object.fromEntries(regions.filter((x) => stats.regions[x.id]).map((x) => {
      const s = stats.regions[x.id];
      return [x.id, { n: x.name, mc: s.monthCount, mv: s.monthVolume, yc: s.ytdCount, yv: s.ytdVolume, pc: s.prevCount, rate: s.rate, term: s.termMonths, debt: s.debt, od: s.overdue, l: cityLinks(x.id) }];
    })),
    c: Object.fromEntries(cities.map((c) => [c.id, c.regionId])),
  };
  const links = cityLinks(regionId);
  const scale = (id: string, title: string, val: string, fill: number, mark: number, avgTxt: string, extra?: React.ReactNode) => (
    <div className="ccs-scale" data-mt={id}>
      <div className="ccs-row"><span>{title}</span><b data-mt="v">{val}</b></div>
      <div className="ccs-track"><i className="ccs-fill" style={{ width: fill + "%" }} /><i className="ccs-mark" style={{ left: mark + "%" }} /></div>
      <p className="ccs-avg">в среднем по России <span>{avgTxt}</span></p>
      {extra}
    </div>
  );
  const yrs = (m: number) => dec(m / 12) + NB + "года";
  return (
    <section className="sec wrap ccs" id="mtStatsBlock" aria-label="Ипотека: статистика по региону" data-region={regionId}>
      <div className="ccs-card">
        <div className="ccs-head">
          <h2>Ипотека: статистика по региону</h2>
          <p className="ccs-sub"><span data-mt="region">{reg.name}</span> · данные Банка России, {stats.ytdLabel}</p>
        </div>
        <div className="ccs-grid">
          <div className="ccs-main">
            <p className="label">Выдано ипотечных кредитов за {stats.ytdLabel}</p>
            <div className="ccs-big" data-mt="big">{intFmt(r.ytdCount)}</div>
            <p className={"ccs-yoy" + (y === null ? " is-hide" : y >= 0 ? " is-up" : " is-down")} data-mt="yoy">
              {y !== null ? <><span className="ccs-arrow" aria-hidden="true">{y >= 0 ? "▲" : "▼"}</span> <span data-mt="yoyt">{yoyTxt(y)}</span></> : null}
            </p>
            <p className="ccs-share">На сумму <b data-mt="sum">{fix(r.ytdVolume / 1000, 1)}</b>{NB}млрд{NB}₽</p>
            <p className="ccs-share" style={{ marginTop: 6 }}>{AVG_MONTH}: <b data-mt="mcred">{r.monthCount > 0 ? dec(r.monthVolume / r.monthCount, 2) : "—"}</b>{NB}млн{NB}₽</p>
            <p className="ccs-share">Доля региона в выдачах ипотеки по России: <b data-mt="inru">{pct1((r.ytdCount / R.ytdCount) * 100)}</b></p>
          </div>
          <div className="ccs-scales">
            {scale("sc1", "Средневзвешенная ставка " + stats.monthLabel, dec(r.rate, 2) + "%", w(r.rate, MAX[0]), w(R.rate, MAX[0]), dec(R.rate, 2) + "%",
              <p className="ccs-hint">Ставка — средняя по всем выданным кредитам, включая льготные программы.</p>)}
            {scale("sc2", "Средний срок кредита", yrs(r.termMonths), w(r.termMonths / 12, MAX[1]), w(R.termMonths / 12, MAX[1]), yrs(R.termMonths))}
            {scale("sc3", "Доля просроченной задолженности", dec(odOf(r), 2) + "%", w(odOf(r), MAX[2]), w(odOf(R), MAX[2]), dec(odOf(R), 2) + "%",
              <p className="ccs-hint">Задолженность по ипотеке {stats.debtDateLabel}: <b data-mt="debt">{fix(r.debt / 1000, 1)}</b>{NB}млрд{NB}₽</p>)}
          </div>
        </div>
        <p className="ccs-cities" data-mt="cities" hidden={links.length === 0}>
          {links.length ? <>Регион включает города на сайте: {links.map(([n, u], i) => <span key={u}>{i ? ", " : ""}<a href={u}>{n}</a></span>)}</> : null}
        </p>
        <div className="ccs-foot">
          <p>Источник: {stats.sources.map(({ name, url }, i) => <span key={url}>{i ? "; " : ""}<a href={url} target="_blank" rel="noopener">{name}</a></span>)}</p>
          <p className="ccs-note">{stats.notes}</p>
        </div>
      </div>
      <script type="application/json" id="mtStats" dangerouslySetInnerHTML={{ __html: JSON.stringify(client).replace(/</g, "\\u003c") }} />
    </section>
  );
}
