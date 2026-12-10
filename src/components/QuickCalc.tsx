import { site } from "@/lib/content";

/** Значения по умолчанию по виду продукта (ставка — только из средних значений Банка России, иначе пусто). */
const DEF: Record<string, { amount: string; down: string; years: string }> = {
  mortgage: { amount: "6 000 000", down: "1 500 000", years: "20" },
  auto: { amount: "2 000 000", down: "400 000", years: "5" },
};
const BASE = { amount: "500 000", down: "0", years: "3" };
/** Какой строке средних ставок ЦБ соответствует вид продукта (только однозначные соответствия). */
const RATE_KEY: Record<string, string> = { cash: "cash", pledge: "flat" };

/** Онлайн-калькулятор платежа на странице продукта: аннуитет, расчёт по кнопке (public/js/quickcalc.js). */
export function QuickCalc({ type }: { type: string }) {
  const d = DEF[type] ?? BASE;
  let rate = "";
  let fromCbr = false;
  const key = RATE_KEY[type];
  const rows = key ? (site.calculator.rates as Record<string, (number | null)[][]>)[key] : null;
  if (rows) {
    const a = parseInt(d.amount.replace(/\s/g, ""), 10);
    const row = rows.find((r) => r[0] == null || a <= (r[0] as number));
    if (row && typeof row[1] === "number") { rate = (Math.round(row[1] * 10) / 10).toString().replace(".", ","); fromCbr = true; }
  }
  return (
    <section className="sec wrap" id="quickcalc">
      <div className="panel qc" data-reveal>
        <h2>Онлайн-калькулятор</h2>
        <form className="qc-form" noValidate autoComplete="off">
          <label className="fld"><span>Ставка, % годовых</span><input id="qcRate" type="text" inputMode="decimal" defaultValue={rate} placeholder="например, 20" maxLength={6} aria-describedby="qcRateH" /><small className="hint" id="qcRateH" aria-live="polite"></small></label>
          <label className="fld"><span>Сумма, ₽</span><input id="qcSum" type="text" inputMode="numeric" defaultValue={d.amount} maxLength={14} aria-describedby="qcSumH" /><small className="hint" id="qcSumH" aria-live="polite"></small></label>
          <label className="fld"><span>Срок, лет</span><input id="qcYears" type="text" inputMode="decimal" defaultValue={d.years} maxLength={5} aria-describedby="qcYearsH" /><small className="hint" id="qcYearsH" aria-live="polite"></small></label>
          <label className="fld"><span>Первоначальный взнос, ₽</span><input id="qcDown" type="text" inputMode="numeric" defaultValue={d.down} maxLength={14} aria-describedby="qcDownH" /><small className="hint" id="qcDownH" aria-live="polite"></small></label>
          <button type="submit" className="pill pill-ink qc-btn" id="qcBtn">Рассчитать</button>
        </form>
        {fromCbr ? <p className="qc-src">Ставка подставлена по среднерыночным данным Банка России ({site.calculator.source.replace(/^Банк России, /, "")}). Это не предложение банка. <a href={site.calculator.sourceUrl} target="_blank" rel="noopener">Источник</a></p> : null}
        <div className="qc-out" id="qcOut" hidden aria-live="polite">
          <div><span>Ежемесячный платёж</span><strong id="qcPay">—</strong></div>
          <div><span>Переплата</span><strong id="qcOver">—</strong></div>
          <div><span>Общая сумма выплат</span><strong id="qcTotal">—</strong></div>
        </div>
        <p className="qc-note">Расчёт примерный. Итоговые условия определяет банк.</p>
      </div>
    </section>
  );
}
