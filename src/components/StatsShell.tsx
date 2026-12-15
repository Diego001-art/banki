import type { ReactNode } from "react";
import { clampW } from "@/lib/stats-fmt";
import { dataUrl } from "@/lib/data-url";

/**
 * Общая разметка блока «статистика по региону» (классы ccs-*). Клиентская часть — statsBlock({...}) в public/js/site.js:
 * элементы находятся по атрибуту data-<attr>="…", числа регионов скрипт берёт из статического файла data-src (site-data/<file>.json), а не из HTML.
 */
export type ScaleDef = { id: string; title: string; val: string; v: number; max: number; avg: number; avgTxt: string; hint?: ReactNode };
export type YoyDef = { y: number | null; text: string; extreme?: boolean };

export function StatsShell(p: {
  attr: string; blockId: string; file: string; typeSlug: string; regionId: string; regionName: string; title: string;
  sub: ReactNode; label: string; big: string; bigTo?: number; yoy: YoyDef; lines: ReactNode;
  scales: ScaleDef[]; links: [string, string][]; sources: { name: string; url: string }[]; notes: string[]; client: unknown;
}) {
  const a = "data-" + p.attr;
  const d = (v: string) => ({ [a]: v });
  const y = p.yoy.y;
  return (
    <section className="sec wrap ccs" id={p.blockId} aria-label={p.title} data-region={p.regionId} data-slug={p.typeSlug} data-src={dataUrl(p.file, p.client)}>
      <div className="ccs-card">
        <div className="ccs-head">
          <h2>{p.title}</h2>
          <p className="ccs-sub"><span {...d("region")}>{p.regionName}</span> · {p.sub}</p>
        </div>
        <div className="ccs-grid">
          <div className="ccs-main">
            <p className="label">{p.label}</p>
            <div className="ccs-big" {...d("big")}>{p.big}</div>
            <p className={"ccs-yoy" + (y === null ? " is-hide" : y >= 0 ? " is-up" : " is-down")} {...d("yoy")} {...(p.yoy.extreme ? { "data-extreme": "1" } : {})}>
              {y !== null ? <><span className="ccs-arrow" aria-hidden="true">{y >= 0 ? "▲" : "▼"}</span> <span {...d("yoyt")}>{p.yoy.text}</span></> : null}
            </p>
            {p.lines}
          </div>
          <div className="ccs-scales">
            {p.scales.map((s) => (
              <div className="ccs-scale" {...d(s.id)} key={s.id}>
                <div className="ccs-row"><span>{s.title}</span><b {...d("v")}>{s.val}</b></div>
                <div className="ccs-track"><i className="ccs-fill" style={{ width: clampW(s.v, s.max) + "%" }} /><i className="ccs-mark" style={{ left: clampW(s.avg, s.max) + "%" }} /></div>
                <p className="ccs-avg">в среднем по России <span>{s.avgTxt}</span></p>
                {s.hint}
              </div>
            ))}
          </div>
        </div>
        <p className="ccs-cities" {...d("cities")} hidden={p.links.length === 0}>
          {p.links.length ? <>Регион включает города на сайте: {p.links.map(([n, u], i) => <span key={u}>{i ? ", " : ""}<a href={u}>{n}</a></span>)}</> : null}
        </p>
        <div className="ccs-foot">
          <p>Источник: {p.sources.map(({ name, url }, i) => <span key={url}>{i ? "; " : ""}<a href={url} target="_blank" rel="noopener">{name}</a></span>)}</p>
          {p.notes.map((n) => <p className="ccs-note" key={n}>{n}</p>)}
        </div>
      </div>
    </section>
  );
}
