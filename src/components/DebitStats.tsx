import fs from "node:fs";
import path from "node:path";
import { regions } from "@/lib/content";
import { NB, cityLinks, dec, pct1, signed } from "@/lib/stats-fmt";
import { StatsShell } from "@/components/StatsShell";

/**
 * «Дебетовые карты: статистика по региону»: только числа из data/stats/debit-cards.json (Банк России).
 * Пересчёт при смене города — statsBlock «dc» в public/js/site.js.
 */
type CReg = { cbrName: string; total: number; debit: number; active: number; debit0: number };
type Cards = { dateLabel: string; notes: string; sources: { name: string; url: string }[]; russia: CReg; regions: Record<string, CReg> };
const cards: Cards = JSON.parse(fs.readFileSync(path.join(process.cwd(), "data/stats/debit-cards.json"), "utf8"));

/** Порог, выше которого годовое изменение помечается data-extreme для ручной проверки. */
export const EXTREME_YOY = 30;
const count = (k: number) => (k >= 1000 ? dec(k / 1000) + NB + "млн" : Math.round(k) + NB + "тыс.");

/** Числа всех регионов для браузера: файл site-data/stats-dc.json. */
export const dcClient = () => ({
  ru: { d: cards.russia.debit },
  r: Object.fromEntries(regions.filter((x) => cards.regions[x.id]).map((x) => {
    const s = cards.regions[x.id];
    return [x.id, { n: x.name, t: s.total, d: s.debit, a: s.active, p: s.debit0 }];
  })),
});

export function DebitStats({ regionId, typeSlug }: { regionId: string; typeSlug: string }) {
  const r = cards.regions[regionId];
  const reg = regions.find((x) => x.id === regionId);
  if (!r || !reg) return null;
  const R = cards.russia;
  const y = r.debit0 > 0 ? (r.debit / r.debit0 - 1) * 100 : null;
  const act = r.debit > 0 ? (r.active / r.debit) * 100 : 0, actR = (R.active / R.debit) * 100;
  const sh = r.total > 0 ? (r.debit / r.total) * 100 : 0, shR = (R.debit / R.total) * 100;
  return (
    <StatsShell
      attr="dc" blockId="dcStatsBlock" file="stats-dc" typeSlug={typeSlug} regionId={regionId} regionName={reg.name}
      title="Дебетовые карты: статистика по региону" sub={"данные Банка России " + cards.dateLabel}
      label="Дебетовых карт в регионе"
      big={count(r.debit)}
      yoy={{ y, text: y === null ? "" : signed(y) + NB + "за" + NB + "год", extreme: y !== null && Math.abs(y) > EXTREME_YOY }}
      lines={<p className="ccs-share">Доля региона в дебетовых картах России: <b data-dc="inru">{pct1((r.debit / R.debit) * 100)}</b></p>}
      scales={[
        { id: "sc1", title: "Карты, которыми пользовались с начала 2026 года", val: pct1(act), v: act, max: 100, avg: actR, avgTxt: pct1(actR) },
        { id: "sc2", title: "Доля дебетовых среди всех платёжных карт", val: pct1(sh), v: sh, max: 100, avg: shR, avgTxt: pct1(shR) },
      ]}
      links={cityLinks(regionId, typeSlug)} sources={cards.sources} notes={[cards.notes]} client={dcClient()}
    />
  );
}
