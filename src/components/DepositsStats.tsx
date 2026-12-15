import fs from "node:fs";
import path from "node:path";
import { regions } from "@/lib/content";
import { NB, cityLinks, dec, money, pct1, signed } from "@/lib/stats-fmt";
import { StatsShell } from "@/components/StatsShell";

/**
 * «Вклады: статистика по региону»: только числа из data/stats/deposits.json (и задолженность из loans.json для сравнения).
 * Пересчёт при смене города — statsBlock «db» в public/js/site.js.
 */
type DReg = { cbrName: string; deposits: number; depositsPrev: number; depositsRub: number };
type Deposits = { dateLabel: string; notes: string; sources: { name: string; url: string }[]; russia: DReg; regions: Record<string, DReg> };
type Loans = { sources: { name: string; url: string }[]; regions: Record<string, { debt: number }> };
const read = <T,>(f: string): T => JSON.parse(fs.readFileSync(path.join(process.cwd(), "data/stats", f), "utf8"));
const dep = read<Deposits>("deposits.json");
const loans = read<Loans>("loans.json");

const MAX = [100, 30];
const sources = [...dep.sources, { name: loans.sources[0].name + " (задолженность для сравнения со сбережениями)", url: loans.sources[0].url }];
const yoy = (a: number, b: number) => (b > 0 ? (a / b - 1) * 100 : null);

/** Строка «Сбережения больше долга…»: [текст до числа, число, текст после]. */
export const ratioParts = (deposits: number, debt: number): [string, string, string] | null => {
  if (!(deposits > 0) || !(debt > 0)) return null;
  const k = deposits / debt;
  return k >= 1 ? ["Сбережения больше долга по кредитам в" + NB, dec(k, 2), NB + "раза"] : ["Долг по кредитам больше сбережений в" + NB, dec(debt / deposits, 2), NB + "раза"];
};

/** Числа всех регионов для браузера: файл site-data/stats-db.json. */
export const dbClient = () => ({
  max: MAX, ru: { dep: dep.russia.deposits },
  r: Object.fromEntries(regions.filter((x) => dep.regions[x.id]).map((x) => {
    const s = dep.regions[x.id];
    return [x.id, { n: x.name, dp: s.deposits, pp: s.depositsPrev, rb: s.depositsRub, ld: loans.regions[x.id]?.debt ?? null }];
  })),
});

export function DepositsStats({ regionId, typeSlug }: { regionId: string; typeSlug: string }) {
  const r = dep.regions[regionId];
  const reg = regions.find((x) => x.id === regionId);
  if (!r || !reg) return null;
  const R = dep.russia;
  const y = yoy(r.deposits, r.depositsPrev);
  const yR = yoy(R.deposits, R.depositsPrev) ?? 0;
  const rub = r.deposits > 0 ? (r.depositsRub / r.deposits) * 100 : 0;
  const rubR = (R.depositsRub / R.deposits) * 100;
  const debt = loans.regions[regionId]?.debt;
  const ratio = debt !== undefined ? ratioParts(r.deposits, debt) : null;
  return (
    <StatsShell
      attr="db" blockId="dbStatsBlock" file="stats-db" typeSlug={typeSlug} regionId={regionId} regionName={reg.name}
      title="Вклады: статистика по региону" sub={"данные Банка России " + dep.dateLabel}
      label="Вклады и средства на счетах жителей региона"
      big={money(r.deposits)}
      yoy={{ y, text: y === null ? "" : signed(y) + NB + "за" + NB + "год" }}
      lines={<>
        <p className="ccs-share">Доля региона в сбережениях россиян: <b data-db="inru">{pct1((r.deposits / R.deposits) * 100)}</b></p>
        <p className="ccs-share" data-db="ratio" hidden={!ratio} style={{ marginTop: 6 }}>{ratio ? <>{ratio[0]}<b>{ratio[1]}</b>{ratio[2]}</> : null}</p>
      </>}
      scales={[
        { id: "sc1", title: "Доля сбережений в рублях", val: pct1(rub), v: rub, max: MAX[0], avg: rubR, avgTxt: pct1(rubR) },
        { id: "sc2", title: "Прирост за год", val: y === null ? "—" : signed(y).replace(/^\+/, ""), v: y ?? 0, max: MAX[1], avg: yR, avgTxt: signed(yR).replace(/^\+/, "") },
      ]}
      links={cityLinks(regionId, typeSlug)} sources={sources} notes={[dep.notes]} client={dbClient()}
    />
  );
}
