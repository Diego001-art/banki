import type { Product, ProductType } from "./schemas";

const nf = new Intl.NumberFormat("ru-RU");
export const rub = (n: number) => nf.format(Math.round(n)) + "\u00a0₽";
export const pct = (n: number) => String(Math.round(n * 1000) / 1000).replace(".", ",") + "%";

export function plural(n: number, one: string, few: string, many: string) {
  const m = n % 10, h = n % 100;
  return m === 1 && h !== 11 ? one : m >= 2 && m <= 4 && (h < 10 || h >= 20) ? few : many;
}

export function months(m: number) {
  if (m % 12 === 0) { const y = m / 12; return y + " " + plural(y, "год", "года", "лет"); }
  return m + " " + plural(m, "месяц", "месяца", "месяцев");
}

function range(min: number | null, max: number | null, f: (n: number) => string) {
  if (min != null && max != null) return min === max ? f(min) : "от " + f(min) + " до " + f(max);
  if (min != null) return "от " + f(min);
  if (max != null) return "до " + f(max);
  return null;
}
function rangePct(min: number | null, max: number | null) {
  if (min != null && max != null) return min === max ? pct(min) : pct(min).replace("%", "") + "–" + pct(max);
  if (min != null) return "от " + pct(min);
  if (max != null) return "до " + pct(max);
  return null;
}

/** Короткая сумма для витрины: 7 500 000 → «7,5 млн», 300 000 → «300 000». */
function short(n: number) {
  if (n >= 1e6) return String(Math.round(n / 1e5) / 10).replace(".", ",") + "\u00a0млн";
  return nf.format(Math.round(n));
}
/** Сумма для витрины: «30 000 – 7,5 млн ₽», «до 18 млн ₽», «от 100 000 ₽». */
function amountShort(min: number | null, max: number | null) {
  if (min != null && max != null) return short(min) + " – " + short(max) + "\u00a0₽";
  if (max != null) return "до " + short(max) + "\u00a0₽";
  if (min != null) return "от " + short(min) + "\u00a0₽";
  return null;
}
/** Срок для витрины: «12–60 мес.», «до 84 мес.». */
function termShort(min: number | null, max: number | null) {
  if (min != null && max != null) return min === max ? min + "\u00a0мес." : min + "–" + max + "\u00a0мес.";
  if (max != null) return "до " + max + "\u00a0мес.";
  if (min != null) return "от " + min + "\u00a0мес.";
  return null;
}
/** Срок микрозайма в днях: «7–365 дн.», «7 дн.». */
function daysShort(min: number | null, max: number | null) {
  if (min != null && max != null) return min === max ? min + "\u00a0дн." : min + "–" + max + "\u00a0дн.";
  if (max != null) return "до " + max + "\u00a0дн.";
  if (min != null) return "от " + min + "\u00a0дн.";
  return null;
}
/** Ставка для витрины: одна нижняя граница — «от 17,99%». */
function rateShort(min: number | null, max: number | null) {
  if (min != null && (max == null || max === min)) return "от " + pct(min);
  return rangePct(min, max);
}

export const dateRu = (iso: string | null) => (iso ? iso.split("-").reverse().join(".") : "");

export type Metric = { label: string; value: string | null; sub?: string | null };

/** Три показателя карточки в зависимости от вида продукта. */
export function metrics(p: Product, t: ProductType): Metric[] {
  const rate: Metric = { label: "Ставка", value: rangePct(p.rateMin, p.rateMax), sub: rangePct(p.pskMin, p.pskMax) ? "ПСК " + rangePct(p.pskMin, p.pskMax) : null };
  const amount: Metric = { label: "Сумма", value: range(p.amountMin, p.amountMax, rub) };
  const term: Metric = { label: "Срок", value: range(p.termMin, p.termMax, months) };
  // витрина «как у агрегаторов»: ПСК, ставка, сумма и срок (наличные) или первый взнос (авто, ипотека)
  const psk: Metric = { label: "ПСК", value: rangePct(p.pskMin, p.pskMax) };
  const rateS: Metric = { label: "Ставка", value: rateShort(p.rateMin, p.rateMax) };
  const sumS: Metric = { label: "Сумма кредита", value: amountShort(p.amountMin, p.amountMax) };
  const down: Metric = { label: "Первый взнос", value: p.downPaymentMin == null ? null : p.downPaymentMin === 0 ? "Без взноса" : "от " + pct(p.downPaymentMin) };
  switch (t.id) {
    case "cash":
    case "pledge":
      return [psk, rateS, sumS, { label: "Срок", value: termShort(p.termMin, p.termMax) }];
    case "auto":
    case "mortgage":
      return [psk, rateS, sumS, down];
    case "card":
      return [
        { label: "Льготный период", value: p.gracePeriodDays != null ? "до " + p.gracePeriodDays + " " + plural(p.gracePeriodDays, "дня", "дней", "дней") : null, sub: rangePct(p.pskMin, p.pskMax) ? "ПСК " + rangePct(p.pskMin, p.pskMax) : null },
        { label: "Кредитный лимит", value: range(p.amountMin, p.amountMax, rub) },
        { label: "Обслуживание", value: p.fee },
      ];
    case "debit":
      return [
        { label: "Кешбэк", value: p.cashback != null ? "до " + pct(p.cashback) : null },
        { label: "Процент на остаток", value: p.depositRate != null ? "до " + pct(p.depositRate) : null },
        { label: "Обслуживание", value: p.fee },
      ];
    case "deposit":
      return [
        // ставка вклада — в depositRate (у вкладов нет ПСК); старые записи — rateMin/rateMax
        { label: "Ставка", value: p.depositRate != null ? "до " + pct(p.depositRate) : rangePct(p.rateMin, p.rateMax) },
        { label: "Срок", value: termShort(p.termMin, p.termMax) ?? (/^Накопительный/i.test(p.productName) ? "Без срока" : null) },
        { label: "Сумма", value: p.amountMin != null ? "от " + rub(p.amountMin) : /^Накопительный/i.test(p.productName) ? "Любая" : null },
      ];
    case "micro":
      // у микрозаймов срок — в днях, ставка — в процентах в день
      return [
        { label: "Сумма", value: p.amountMax != null ? "до " + short(p.amountMax) + "\u00a0₽" : amountShort(p.amountMin, p.amountMax) },
        { label: "Срок", value: daysShort(p.termMin, p.termMax) },
        psk,
        { label: "Ставка в день", value: rangePct(p.rateMin, p.rateMax) },
      ];
    case "business":
      return [
        { label: "Регистрация", value: p.fee },
        { label: "Обслуживание счёта", value: p.conditions },
      ];
    default:
      return [rate, amount, term];
  }
}
