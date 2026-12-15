import { z } from "zod";

/** Дата в формате ГГГГ-ММ-ДД. */
export const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "дата в формате ГГГГ-ММ-ДД");
const url = z.string().url();
const nullableStr = z.string().min(1).nullable();

export const StatusSchema = z.enum(["draft", "review", "published", "archived"]);
export const CityIndexStatusSchema = z.enum(["draft", "review", "published", "noindex", "archived"]);
export const ProductTypeIdSchema = z.enum(["cash", "card", "mortgage", "auto", "refi", "debit", "deposit", "micro", "business", "pledge"]);

export const SourceSchema = z.object({
  url,
  title: z.string().min(1),
  checkedAt: isoDate,
});

export const SiteSchema = z.object({
  siteName: z.string().min(1),
  siteUrl: url,
  mode: z.enum(["preview", "production"]),
  /** Пока false — на всех страницах noindex, robots.txt закрыт, sitemap пустой. */
  indexing: z.boolean(),
  /** Определение города по IP через сторонний сервис. */
  geoLookup: z.boolean(),
  operator: z.object({
    type: z.enum(["ООО", "ИП", "АО", "ПАО"]).nullable(),
    name: nullableStr,
    inn: z.string().regex(/^\d{10}(\d{2})?$/, "ИНН — 10 или 12 цифр").nullable(),
    ogrn: z.string().regex(/^\d{13}(\d{2})?$/, "ОГРН/ОГРНИП — 13 или 15 цифр").nullable(),
    address: nullableStr,
    email: z.string().email().nullable(),
    phone: nullableStr,
    pdResponsible: nullableStr,
    pdEmail: z.string().email().nullable(),
  }),
  commercial: z.object({
    model: nullableStr,
    affiliateLinks: z.boolean(),
    disclosure: nullableStr,
  }),
  conditionsCheckedAt: isoDate.nullable(),
  calculator: z.object({
    source: z.string().min(1),
    sourceUrl: url,
    /** [порог суммы или null, среднерыночная ПСК, предельная ПСК] */
    rates: z.record(z.array(z.tuple([z.number().nullable(), z.number(), z.number()])).min(1)),
  }),
});

export const ProductTypeSchema = z.object({
  id: ProductTypeIdSchema,
  slug: z.string().regex(/^[a-z0-9-]+$/),
  name: z.string().min(1),
  one: z.string().min(1),
  title: z.string().min(1),
});

export const RegionsSchema = z.object({
  districts: z.array(z.object({ id: z.string().min(1), short: z.string().min(1), name: z.string().min(1) })),
  regions: z.array(
    z.object({
      id: z.string().min(1),
      slug: z.string().regex(/^[a-z0-9-]+$/),
      name: z.string().min(1),
      districtId: z.string().min(1),
    }),
  ),
});

export const LocalFactSchema = z.object({ text: z.string().min(1), source: SourceSchema });

export const CitySchema = z.object({
  id: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
  slug: z.string().regex(/^[a-z0-9-]+$/),
  name: z.string().min(1),
  nameIn: z.string().min(1),
  regionId: z.string().min(1),
  /** Регулярное выражение (без учёта регистра) для определения города по IP: проверяется и на исходном названии, и на упрощённом (canon в public/js/site.js). Новые города — «^<canon названия>$». */
  geoMatch: z.string().min(1),
  banner: z.string().min(1),
  thumb: z.string().min(1),
  /** Центр города [долгота, широта] — для виджета Яндекс Карт. */
  center: z.tuple([z.number().min(19).max(180), z.number().min(41).max(70)]).optional(),
  indexStatus: CityIndexStatusSchema,
  /** «Опубликовано» ещё не значит «индексируется» — флаг ставит редактор после шлюза. */
  indexable: z.boolean(),
  population: z.object({ value: z.number().int().positive(), source: SourceSchema }).nullable(),
  searchEvidence: z.string().min(1).nullable(),
  localFacts: z.array(LocalFactSchema),
  contentVersion: z.number().int().positive(),
  editor: nullableStr,
  reviewedAt: isoDate.nullable(),
});

export const LenderSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  slug: z.string().regex(/^[a-z0-9-]+$/),
  name: z.string().min(1),
  legalName: nullableStr,
  cbrLicense: nullableStr,
  officialUrl: url,
  domain: z.string().min(1),
  colors: z.object({ c1: z.string().regex(/^#[0-9A-Fa-f]{6}$/), c2: z.string().regex(/^#[0-9A-Fa-f]{6}$/) }),
  logo: nullableStr,
  partnership: z.enum(["none", "affiliate", "contract"]),
  /** bank — банк; mfo — микрофинансовая организация (показывается только в микрозаймах). */
  kind: z.enum(["bank", "mfo"]).optional(),
  status: StatusSchema,
  checkedAt: isoDate.nullable(),
  approvedBy: nullableStr,
  sources: z.array(SourceSchema),
  notes: z.string().nullable(),
});

const num = z.number().nonnegative().nullable();

export const ProductSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  lenderId: z.string().min(1),
  productName: z.string().min(1),
  productType: ProductTypeIdSchema,
  url: url.nullable(),
  affiliateUrl: url.nullable(),
  /** Сумма, ₽ */
  amountMin: num,
  amountMax: num,
  /** Срок, месяцев */
  termMin: num,
  termMax: num,
  /** Ставка, % годовых */
  rateMin: num,
  rateMax: num,
  /** Полная стоимость кредита, % годовых */
  pskMin: num,
  pskMax: num,
  gracePeriodDays: num,
  /** Первоначальный взнос, % */
  downPaymentMin: num,
  /** Кешбэк, % */
  cashback: num,
  /** Процент на остаток, % годовых */
  depositRate: num,
  fee: nullableStr,
  eligibility: z.array(z.string().min(1)),
  conditions: nullableStr,
  tags: z.array(z.string().min(1)),
  /** Где продукт доступен: ["*"] — вся Россия, иначе id регионов. */
  regionIds: z.array(z.string().min(1)).min(1),
  /** Где не показывать: федеральные округа, регионы, города. */
  hidden: z.object({
    districts: z.array(z.string()),
    regions: z.array(z.string()),
    cities: z.array(z.string()),
  }),
  sourceUrl: url.nullable(),
  checkedAt: isoDate.nullable(),
  validUntil: isoDate.nullable(),
  status: StatusSchema,
  disclosure: nullableStr,
  approvedBy: nullableStr,
  sortOrder: z.number().int(),
});

/** Реферальная ссылка на услугу банка: одна на пару (банк, вид), действует на всех городских страницах. */
export const ReferralSchema = z.object({
  lenderId: z.string().min(1),
  type: ProductTypeIdSchema,
  url: z.string().url().refine((u) => u.startsWith("https://"), "ссылка должна начинаться с https://"),
  active: z.boolean(),
  updatedAt: isoDate,
});
export type Referral = z.infer<typeof ReferralSchema>;

export const GuideBlockSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("p"), text: z.string().min(1) }),
  z.object({ type: z.literal("h2"), text: z.string().min(1) }),
  z.object({ type: z.literal("ul"), items: z.array(z.string().min(1)).min(1) }),
]);

export const GuideSchema = z.object({
  slug: z.string().regex(/^[a-z0-9-]+$/),
  title: z.string().min(1),
  description: z.string().min(1),
  status: StatusSchema,
  indexable: z.boolean(),
  author: nullableStr,
  editor: nullableStr,
  publishedAt: isoDate.nullable(),
  updatedAt: isoDate.nullable(),
  reviewDue: isoDate.nullable(),
  blocks: z.array(GuideBlockSchema).min(1),
  sources: z.array(SourceSchema),
});

export const AuthorsSchema = z.array(
  z.object({ id: z.string().min(1), name: z.string().min(1), role: z.string().min(1), bio: z.string().nullable() }),
);

export const TextsSchema = z.record(z.string());

/** Раздел текста страницы: абзацы, маркированный список или шаги. {city} — название города в предложном падеже. */
const PageSectionSchema = z
  .object({ h2: z.string().min(1), text: z.array(z.string().min(1)).optional(), list: z.array(z.string().min(1)).optional(), steps: z.array(z.string().min(1)).optional() })
  .refine((s) => s.text?.length || s.list?.length || s.steps?.length, "у раздела нет текста");
const FaqSchema = z.array(z.object({ q: z.string().min(1), a: z.string().min(1) }));

export const ProductPageSchema = z.object({
  seoTitle: z.string().min(10).max(80),
  description: z.string().min(50).max(200),
  h1: z.string().min(1),
  lead: z.string().min(1),
  sections: z.array(PageSectionSchema).min(1),
  faq: FaqSchema,
  /** Заголовок блока «Частые вопросы» в конце страницы продукта. */
  faqTitle: z.string().min(1).optional(),
  /** SEO-блок в конце страницы продукта: h2 и абзацы с подстановкой {city}. */
  seo: z.object({ h2: z.string().min(1), text: z.array(z.string().min(1)).min(1) }).optional(),
});
export const ProductPagesSchema = z.record(ProductTypeIdSchema, ProductPageSchema);

const ListBlockSchema = z.object({ h2: z.string().min(1), items: z.array(z.string().min(1)).min(1) });
export const CityPageSchema = z.object({
  seoTitle: z.string().min(10),
  description: z.string().min(50),
  h2: z.string().min(1),
  intro: z.string().min(1),
  steps: ListBlockSchema,
  products: z.object({ h2: z.string().min(1) }),
  requirements: ListBlockSchema,
  nearby: z.object({ h2: z.string().min(1) }),
  faq: FaqSchema,
});
export type ProductPage = z.infer<typeof ProductPageSchema>;
export type PageSection = z.infer<typeof PageSectionSchema>;
export type CityPage = z.infer<typeof CityPageSchema>;

export type Site = z.infer<typeof SiteSchema>;
export type ProductType = z.infer<typeof ProductTypeSchema>;
export type Regions = z.infer<typeof RegionsSchema>;
export type Region = Regions["regions"][number];
export type District = Regions["districts"][number];
export type City = z.infer<typeof CitySchema>;
export type Lender = z.infer<typeof LenderSchema>;
export type Product = z.infer<typeof ProductSchema>;
export type Guide = z.infer<typeof GuideSchema>;
export type Source = z.infer<typeof SourceSchema>;
