/**
 * Проверка контента перед сборкой (ТЗ, разделы 4 и 11).
 * Ошибка → сборка останавливается. Предупреждения только печатаются.
 */
import fs from "node:fs";
import path from "node:path";
import { cities, guides, lenders, products, referrals, regions, districts, site, texts, types, offersInCity } from "../src/lib/content";
import { cityBlockers, guideBlockers, lenderBlockers, productBlockers, today } from "../src/lib/eligibility";

const errors: string[] = [];
const warns: string[] = [];
const err = (m: string) => errors.push(m);

function unique(name: string, values: string[]) {
  const seen = new Set<string>();
  for (const v of values) { if (seen.has(v)) err(`${name}: повтор «${v}»`); seen.add(v); }
}
unique("регионы.id", regions.map((r) => r.id));
unique("регионы.slug", regions.map((r) => r.slug));
unique("города.id", cities.map((c) => c.id));
unique("города.slug", cities.map((c) => c.slug));
unique("кредиторы.id", lenders.map((l) => l.id));
unique("кредиторы.slug", lenders.map((l) => l.slug));
unique("продукты.id", products.map((p) => p.id));
unique("гид.slug", guides.map((g) => g.slug));
unique("виды.slug", types.map((t) => t.slug));

// Корневые адреса, которые не должны совпадать с id городов (старые редиректы /kazan/)
const reserved = new Set(["kredity", "potrebitelskiy", "ipoteka", "avtokredity", "kreditnye-karty", "debetovye-karty", "vklady", "pod-zalog", "refinansirovanie", "banki", "goroda", "gid", "kalkulyator", "o-proekte", "kontakty", "mikrozaymy", "biznes", "pravovaya-informatsiya", "admin", "data", "site-data", "img", "js", "vendor"]);
cities.forEach((c) => { if (reserved.has(c.id)) err(`город ${c.id}: id совпадает с разделом сайта`); });
// Адреса /<вид>/<город>/: slug города — часть URL; старые /<id города>/ не должны совпадать со slug видов
const typeSlugs = new Set(types.map((x) => x.slug));
cities.forEach((c) => {
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(c.slug)) err(`город ${c.id}: slug «${c.slug}» не годится для URL (латиница, цифры, дефис)`);
  if (typeSlugs.has(c.id) || typeSlugs.has(c.slug)) err(`город ${c.id}: id или slug совпадает со slug вида продукта`);
});

const regionIds = new Set(regions.map((r) => r.id));
const districtIds = new Set(districts.map((d) => d.id));
const cityIds = new Set(cities.map((c) => c.id));
regions.forEach((r) => { if (!districtIds.has(r.districtId)) err(`регион ${r.id}: нет округа ${r.districtId}`); });
cities.forEach((c) => { if (!regionIds.has(c.regionId)) err(`город ${c.id}: нет региона ${c.regionId}`); });

const pub = (p: string) => path.join("public", p);
// Фото городов добавляются отдельно от данных: нехватка файла — предупреждение, сборку не останавливает (на странице будет битая картинка).
// thumb сейчас нигде не выводится (карусель городов не используется), поэтому его отсутствие не проверяется.
const noBanner = cities.filter((c) => !fs.existsSync(pub(c.banner)));
cities.forEach((c) => {
  try { new RegExp(c.geoMatch, "i"); } catch { err(`город ${c.id}: geoMatch «${c.geoMatch}» — некорректное регулярное выражение`); }
});
Object.entries(texts).forEach(([k, v]) => {
  if ((k.endsWith(".img") || k === "logo") && v && !fs.existsSync(pub(v))) err(`текст ${k}: нет файла ${v}`);
});

const now = today();
products.forEach((p) => {
  const l = lenders.find((x) => x.id === p.lenderId);
  if (!l) err(`продукт ${p.id}: нет кредитора ${p.lenderId}`);
  p.regionIds.forEach((r) => { if (r !== "*" && !regionIds.has(r)) err(`продукт ${p.id}: нет региона ${r}`); });
  p.hidden.districts.forEach((d) => { if (!districtIds.has(d)) err(`продукт ${p.id}: скрыт в неизвестном округе ${d}`); });
  p.hidden.regions.forEach((r) => { if (!regionIds.has(r)) err(`продукт ${p.id}: скрыт в неизвестном регионе ${r}`); });
  p.hidden.cities.forEach((c) => { if (!cityIds.has(c)) err(`продукт ${p.id}: скрыт в неизвестном городе ${c}`); });
  if (p.amountMin != null && p.amountMax != null && p.amountMin > p.amountMax) err(`продукт ${p.id}: сумма от > до`);
  if (p.termMin != null && p.termMax != null && p.termMin > p.termMax) err(`продукт ${p.id}: срок от > до`);
  if (p.rateMin != null && p.rateMax != null && p.rateMin > p.rateMax) err(`продукт ${p.id}: ставка от > до`);
  if (p.pskMin != null && p.pskMax != null && p.pskMin > p.pskMax) err(`продукт ${p.id}: ПСК от > до`);
  if (p.status === "published") {
    const b = productBlockers(p, l, now, site.commercial.disclosure);
    if (b.length) err(`продукт ${p.id} опубликован, но: ${b.join("; ")}`);
  }
});
lenders.forEach((l) => {
  if (l.status === "published") { const b = lenderBlockers(l); if (b.length) err(`кредитор ${l.id} опубликован, но: ${b.join("; ")}`); }
});
cities.forEach((c) => {
  if (c.indexable) { const b = cityBlockers(c, offersInCity(c).length); if (b.length) err(`город ${c.id} помечен индексируемым, но: ${b.join("; ")}`); }
  c.localFacts.forEach((f, i) => { if (!f.source.url) err(`город ${c.id}: факт ${i + 1} без источника`); });
});
guides.forEach((g) => {
  if (g.status === "published") { const b = guideBlockers(g); if (b.length) err(`материал ${g.slug} опубликован, но: ${b.join("; ")}`); }
});

if (site.indexing) {
  const o = site.operator;
  if (!o.name || !o.inn || !o.ogrn || !o.email) err("индексация включена, но реквизиты оператора не заполнены (ТЗ, раздел 6)");
  if (site.mode !== "production") err("индексация включена в режиме preview");
}
if (site.commercial.affiliateLinks && !site.commercial.disclosure) err("включены партнёрские ссылки без текста раскрытия");

const typeIds = new Set(types.map((x) => x.id));
const refSeen = new Set<string>();
referrals.forEach((r) => {
  const k = `${r.lenderId}/${r.type}`;
  if (!lenders.some((l) => l.id === r.lenderId)) err(`реферальная ссылка ${k}: нет банка ${r.lenderId}`);
  if (!typeIds.has(r.type)) err(`реферальная ссылка ${k}: неизвестная услуга ${r.type}`);
  if (!r.url.startsWith("https://")) err(`реферальная ссылка ${k}: ссылка должна быть https`);
  if (refSeen.has(k)) err(`реферальные ссылки: повтор пары банк/услуга «${k}»`);
  refSeen.add(k);
});
if (referrals.some((r) => r.active) && !site.commercial.disclosure) err("есть активные реферальные ссылки, но в data/site.json нет текста раскрытия (commercial.disclosure)");

const count = (s: string) => products.filter((p) => p.status === s).length;
warns.push(`продукты: опубликовано ${count("published")}, черновиков ${count("draft")}, на проверке ${count("review")}`);
warns.push(`кредиторы опубликованы: ${lenders.filter((l) => l.status === "published").length} из ${lenders.length}`);
if (noBanner.length) warns.push(`фото городов: нет файла у ${noBanner.length} из ${cities.length} (${noBanner.slice(0, 5).map((c) => c.banner).join(", ")}…)`);
warns.push(`города: ${cities.length}, регионов: ${regions.length}`);
warns.push(`индексация: ${site.indexing ? "включена" : "выключена (noindex на всех страницах)"}`);

warns.forEach((w) => console.log("• " + w));
if (errors.length) {
  console.error("\nОшибки контента (" + errors.length + "):");
  errors.forEach((e) => console.error("  ✗ " + e));
  process.exit(1);
}
console.log("Контент в порядке.");
