import { cities, servicePath } from "@/lib/content";
import { href } from "@/lib/paths";

/** Общие форматтеры блоков «статистика по региону». Формат совпадает с stDec/stInt/stFix/stMoney в public/js/site.js. */
export const NB = "\u00a0";
export const dec = (n: number, d = 1) => n.toFixed(d).replace(".", ",");
export const intFmt = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, NB);
export const fix = (n: number, d: number) => { const [i, f] = n.toFixed(d).split("."); return intFmt(+i) + (f ? "," + f : ""); };
export const pct1 = (p: number) => (p > 0 && p < 0.1 ? "менее 0,1" : dec(p)) + "%";
export const pct2 = (p: number) => dec(p, 2) + "%";
export const signed = (y: number, d = 1) => (y >= 0 ? "+" : "−") + dec(Math.abs(y), d) + "%";
/** Сумма из млн руб.: до 1000 млрд — «X,X млрд ₽», от 1000 млрд — «Y,YY трлн ₽». */
export const money = (mln: number) => (mln >= 1e6 ? fix(mln / 1e6, 2) + NB + "трлн" + NB + "₽" : fix(mln / 1000, 1) + NB + "млрд" + NB + "₽");
export const clampW = (v: number, max: number) => Math.max(0, Math.min(100, (v / max) * 100));

/** Сколько городов региона перечисляется в тексте блока (в HTML и при смене города в браузере, см. REGION_LINKS в site.js). */
export const REGION_LINKS = 30;
/** Города региона на сайте: ссылки на ту же услугу (typeSlug) для города. Список — для HTML; остальное скрипт строит из каталога. */
export const cityLinks = (rid: string, typeSlug: string) => cities.filter((c) => c.regionId === rid && c.indexStatus !== "archived").slice(0, REGION_LINKS).map((c) => [c.name, href(servicePath(typeSlug, c))] as [string, string]);
/** JSON для <script type="application/json">: «<» экранируется. */
export const jsonForScript = (o: unknown) => JSON.stringify(o).replace(/</g, "\\u003c");
