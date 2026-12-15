/**
 * Загрузка и проверка данных. Любая ошибка схемы останавливает сборку.
 */
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import {
  AuthorsSchema, CityPageSchema, CitySchema, GuideSchema, LenderSchema, ProductPagesSchema, ProductSchema, ProductTypeSchema, ReferralSchema, RegionsSchema, SiteSchema, TextsSchema,
  type City, type CityPage, type Guide, type Lender, type Product, type ProductPage, type ProductType, type Referral, type Region, type Site,
} from "./schemas";
import { availableIn, isLenderVisible, isProductPublishable, today } from "./eligibility";
import { metrics } from "./format";
import { BASE_PATH } from "./paths";
import { z } from "zod";

const ROOT = process.cwd();
const read = (p: string) => JSON.parse(fs.readFileSync(path.join(ROOT, p), "utf8"));
function load<T>(file: string, schema: z.ZodType<T>): T {
  const r = schema.safeParse(read(file));
  if (!r.success) throw new Error(file + ": " + r.error.issues.map((i) => i.path.join(".") + " — " + i.message).join("; "));
  return r.data;
}

const siteFile: Site = load("data/site.json", SiteSchema);
/** SITE_URL (например, https://cashsoft.ru при сборке для своего домена) важнее siteUrl из data/site.json. */
export const site: Site = { ...siteFile, siteUrl: (process.env.SITE_URL || "").trim().replace(/\/+$/, "") || siteFile.siteUrl };
export const types: ProductType[] = load("data/product-types.json", z.array(ProductTypeSchema));
const reg = load("data/regions.json", RegionsSchema);
export const districts = reg.districts;
export const regions: Region[] = reg.regions;
export const cities: City[] = load("data/cities.json", z.array(CitySchema));
export const lenders: Lender[] = load("data/lenders.json", z.array(LenderSchema));
export const products: Product[] = load("data/products.json", z.array(ProductSchema));
export const referrals: Referral[] = load("data/referrals.json", z.array(ReferralSchema));
export const texts: Record<string, string> = load("content/texts.json", TextsSchema);
export const authors = load("content/authors.json", AuthorsSchema);
export const guides: Guide[] = fs
  .readdirSync(path.join(ROOT, "content/guides"))
  .filter((f) => f.endsWith(".json"))
  .sort()
  .map((f) => load("content/guides/" + f, GuideSchema));

const productPages = load("content/product-pages.json", ProductPagesSchema);
for (const ty of types) if (!productPages[ty.id]) throw new Error("content/product-pages.json: нет текста для " + ty.id);
export const productPage = (id: string): ProductPage => productPages[id as keyof typeof productPages]!;
export const cityPage: CityPage = load("content/city-page.json", CityPageSchema);

export const t = (key: string) => {
  const v = texts[key];
  if (v == null) throw new Error("Нет текста: " + key);
  return v;
};

export const regionOf = (c: City) => regions.find((r) => r.id === c.regionId)!;
export const districtOf = (r: Region) => districts.find((d) => d.id === r.districtId)!;
export const MOSCOW_ID = "moscow";
/** Города без архивных. */
export const liveCities = cities.filter((c) => c.indexStatus !== "archived");
/** Slug города в адресе услуги: у Москвы адреса города нет (Москва = базовая страница услуги). */
export const cityUrlSlug = (c: City) => (c.id === MOSCOW_ID ? undefined : c.slug);
/** Страница услуги для города: /<вид>/ для Москвы, /<вид>/<город>/ для остальных. */
export const servicePath = (typeSlug: string, c?: City) => "/" + typeSlug + "/" + (c && cityUrlSlug(c) ? c.slug + "/" : "");
/** Страница города = кредиты наличными (/potrebitelskiy/<город>/). */
export const cityPath = (c: City) => servicePath(types.find((x) => x.id === "cash")?.slug ?? "potrebitelskiy", c);
export const lenderOf = (id: string) => lenders.find((l) => l.id === id);
export const visibleLenders = lenders.filter((l) => isLenderVisible(l, site));
/** Только банки (без МФО) — для счётчиков и списков «банков». */
export const visibleBanks = visibleLenders.filter((l) => l.kind !== "mfo");
export const publishedProducts = products.filter((p) => isProductPublishable(p, lenderOf(p.lenderId), today(), site.commercial.disclosure));
export const typeById = (id: string) => types.find((x) => x.id === id)!;
/** Страница вида продукта (и её городские версии) индексируется только при достаточном числе проверенных предложений. */
export const MIN_OFFERS = 3;
export const isTypeIndexable = (typeId: string) => publishedProducts.filter((p) => p.productType === typeId).length >= MIN_OFFERS;

export function offersInCity(c: City, type?: string) {
  const r = regionOf(c), d = r.districtId;
  return publishedProducts.filter((p) => (!type || p.productType === type) && availableIn(p, c.id, r.id, d));
}

/** Реферальная ссылка продукта: только активная запись из data/referrals.json, иначе null (старое поле affiliateUrl не используется). */
export const affiliateFor = (p: Pick<Product, "lenderId" | "productType">): string | null =>
  referrals.find((r) => r.active && r.lenderId === p.lenderId && r.type === p.productType)?.url ?? null;

/** Компактный каталог для браузера: только то, что прошло публикационный шлюз. Строится один раз за сборку. */
let catalogMemo: ReturnType<typeof buildCatalog> | null = null;
export function catalog() {
  return (catalogMemo ??= buildCatalog());
}
function buildCatalog() {
  return {
    base: BASE_PATH,
    pageSize: 10,
    today: today(),
    types: types.map((x) => ({ id: x.id, slug: x.slug, name: x.name, one: x.one })),
    districts,
    regions: regions.map((r) => ({ id: r.id, slug: r.slug, name: r.name, districtId: r.districtId })),
    cities: cities
      .filter((c) => c.indexStatus !== "archived")
      .map((c) => ({ id: c.id, slug: c.slug, name: c.name, nameIn: c.nameIn, regionId: c.regionId, banner: c.banner, thumb: c.thumb, geo: c.geoMatch, center: c.center })),
    lenders: visibleLenders.map((l) => ({ id: l.id, slug: l.slug, name: l.name, url: l.officialUrl, domain: l.domain, c1: l.colors.c1, c2: l.colors.c2, logo: l.logo, kind: l.kind ?? "bank" })),
    offers: publishedProducts.map((p) => ({
      id: p.id, lenderId: p.lenderId, type: p.productType, name: p.productName, url: p.url, affiliateUrl: affiliateFor(p),
      metrics: metrics(p, typeById(p.productType)).map((m) => [m.label, m.value, m.sub ?? null]),
      tags: p.tags, checkedAt: p.checkedAt, validUntil: p.validUntil, sourceUrl: p.sourceUrl, disclosure: p.disclosure,
      regionIds: p.regionIds, hidden: p.hidden, sort: p.sortOrder,
    })),
  };
}
export type Catalog = ReturnType<typeof catalog>;

/**
 * Каталог в виде статического файла site-data/catalog.json (его читает public/js/site.js). Одинаков для всех страниц,
 * поэтому в HTML не встраивается. Фото города по умолчанию (img/cities/<id>.webp и sm/<id>.webp) в файл не пишется —
 * скрипт достраивает путь сам; пишутся только отличающиеся (общее фото у нескольких городов).
 */
let catalogJsonMemo: string | null = null;
export function catalogJson(): string {
  if (!catalogJsonMemo) {
    const cat = catalog();
    const slim = {
      ...cat,
      cities: cat.cities.map((c) => {
        const o: Record<string, unknown> = { ...c };
        if (c.banner === "img/cities/" + c.id + ".webp") delete o.banner;
        if (c.thumb === "img/cities/sm/" + c.id + ".webp") delete o.thumb;
        if (!c.center) delete o.center;
        return o;
      }),
    };
    catalogJsonMemo = JSON.stringify(slim);
  }
  return catalogJsonMemo;
}

/** Тот же рендерер, что и в браузере (public/js/offers-render.js). */
type Renderer = {
  tabs(c: Catalog, city: string, type: string, bank: string | null, today: string): string;
  list(c: Catalog, city: string, type: string, bank: string | null, shown: number, today: string): { html: string; count: string; rest: number; more: string; empty?: boolean };
  banks(c: Catalog, city: string, bank: string | null, today: string): string;
  rail(c: Catalog, cur: string): string;
};
let renderer: Renderer | null = null;
export function render(): Renderer {
  if (!renderer) {
    const code = fs.readFileSync(path.join(ROOT, "public/js/offers-render.js"), "utf8");
    const ctx: { module: { exports: Partial<Renderer> } } = { module: { exports: {} } };
    vm.runInNewContext(code, ctx);
    renderer = ctx.module.exports as Renderer;
  }
  return renderer;
}
