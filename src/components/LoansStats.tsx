import fs from "node:fs";
import path from "node:path";
import { regions } from "@/lib/content";
import { NB, cityLinks, fix, money, pct1, pct2, signed } from "@/lib/stats-fmt";
import { StatsShell } from "@/components/StatsShell";

/**
 * «Кредиты населению: статистика по региону» (страницы кредитов наличными, микрозаймов и кредитов под залог): только числа из
 * data/stats/loans.json и data/stats/mortgage.json (Банк России). Пересчёт при смене города — statsBlock «ln» в public/js/site.js.
 */
type LReg = { cbrName: string; monthVolume: number; debt: number; overdue: number; monthVolumePrev: number; debtPrev: number };
type Loans = { debtDateLabel: string; notes: string; sources: { name: string; url: string }[]; russia: LReg; regions: Record<string, LReg> };
type Mortgage = { sources: { name: string; url: string }[]; russia: { monthVolume: number }; regions: Record<string, { monthVolume: number }> };
const read = <T,>(f: string): T => JSON.parse(fs.readFileSync(path.join(process.cwd(), "data/stats", f), "utf8"));
const loans = read<Loans>("loans.json");
const mortgage = read<Mortgage>("mortgage.json");

const MAX = [10, 100];
const YOY_TAIL = "к октябрю 2025";
const MORTGAGE_SRC = mortgage.sources.find((s) => s.url.endsWith("02_11_New_loans_mortgage.xlsx"));
const sources = [...loans.sources, ...(MORTGAGE_SRC ? [{ name: "Банк России. Показатели рынка жилищного (ипотечного жилищного) кредитования, региональный разрез: объём предоставленных ипотечных жилищных кредитов (для доли ипотеки в выдачах)", url: MORTGAGE_SRC.url }] : [])];

const yoy = (a: number, b: number) => (b > 0 ? (a / b - 1) * 100 : null);
const nonMortgage = (mv: number, mm: number | undefined) => (mm !== undefined && mv - mm > 0 ? mv - mm : null);

/** Числа всех регионов для браузера: файл site-data/stats-ln.json. */
export const lnClient = () => ({
  max: MAX, tail: YOY_TAIL.replace(/ /g, NB), ru: { mv: loans.russia.monthVolume },
  r: Object.fromEntries(regions.filter((x) => loans.regions[x.id]).map((x) => {
    const s = loans.regions[x.id];
    return [x.id, { n: x.name, mv: s.monthVolume, mp: s.monthVolumePrev, d: s.debt, dp: s.debtPrev, od: s.overdue, mm: mortgage.regions[x.id]?.monthVolume ?? null }];
  })),
});

export function LoansStats({ regionId, typeSlug }: { regionId: string; typeSlug: string }) {
  const r = loans.regions[regionId];
  const reg = regions.find((x) => x.id === regionId);
  if (!r || !reg) return null;
  const R = loans.russia;
  const mm = mortgage.regions[regionId]?.monthVolume;
  const mmR = mortgage.russia.monthVolume;
  const y = yoy(r.monthVolume, r.monthVolumePrev);
  const nm = nonMortgage(r.monthVolume, mm);
  const od = (x: LReg) => (x.debt > 0 ? (x.overdue / x.debt) * 100 : 0);
  const mshare = mm !== undefined && r.monthVolume > 0 ? (mm / r.monthVolume) * 100 : 0;
  const mshareR = (mmR / R.monthVolume) * 100;
  const g = yoy(r.debt, r.debtPrev);
  return (
    <StatsShell
      attr="ln" blockId="lnStatsBlock" file="stats-ln" typeSlug={typeSlug} regionId={regionId} regionName={reg.name}
      title="Кредиты населению: статистика по региону" sub="данные Банка России, октябрь 2026 года"
      label="Выдано кредитов физическим лицам в октябре 2026 года"
      big={money(r.monthVolume)}
      yoy={{ y, text: y === null ? "" : signed(y) + NB + YOY_TAIL.replace(/ /g, NB) }}
      lines={<>
        <p className="ccs-share" data-ln="nom" hidden={nm === null}>из них без учёта ипотеки: <b data-ln="nomv">{nm === null ? "" : money(nm)}</b></p>
        <p className="ccs-share">Доля региона в выдачах по России: <b data-ln="inru">{pct1((r.monthVolume / R.monthVolume) * 100)}</b></p>
      </>}
      scales={[
        { id: "sc1", title: "Доля просроченной задолженности", val: pct2(od(r)), v: od(r), max: MAX[0], avg: od(R), avgTxt: pct2(od(R)),
          hint: <p className="ccs-hint">Задолженность по кредитам физлиц {loans.debtDateLabel}: <b data-ln="debt">{fix(r.debt / 1000, 1)}</b>{NB}млрд{NB}₽ (<span data-ln="dg">{g === null ? "—" : signed(g)}</span>{NB}за{NB}год)</p> },
        { id: "sc2", title: "Доля ипотеки в выдачах октября", val: pct1(mshare), v: mshare, max: MAX[1], avg: mshareR, avgTxt: pct1(mshareR) },
      ]}
      links={cityLinks(regionId, typeSlug)} sources={sources} notes={[loans.notes]} client={lnClient()}
    />
  );
}
