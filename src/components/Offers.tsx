import type { ReactNode } from "react";
import { catalog, render, t } from "@/lib/content";
import { today } from "@/lib/eligibility";
import { Disclosure } from "./Disclosure";
import { asset } from "@/lib/paths";

type Props = { cityId: string; type: string; bank?: string | null; title: ReactNode; text?: string; textKey?: string; bare?: boolean };

/** Список предложений. HTML формируется при сборке тем же кодом, что и в браузере. */
export function Offers({ cityId, type, bank = null, title, text, textKey = "offers.text", bare = false }: Props) {
  const cat = catalog(), r = render(), d = today();
  const l = r.list(cat, cityId, type, bank, cat.pageSize, d);
  return (
    <section className={"sec wrap" + (bare ? " offers-bare" : "")} id="offers" data-type={type} data-bank={bank ?? undefined}>
      {bare ? null : (
        <>
          <div className="sec-head" data-reveal>
            <h2>{title}</h2>
            <p data-t={text ? undefined : textKey}>{text ?? t(textKey)}</p>
          </div>
          <div className="chips" id="offTabs" role="tablist" aria-label="Вид продукта" dangerouslySetInnerHTML={{ __html: r.tabs(cat, cityId, type, bank, d) }} />
        </>
      )}
      {bare && type === "mortgage" ? (
        <div className="mort-banner" aria-hidden="true"><span className="mort-anim" style={{ backgroundImage: "url(" + asset("img/ipoteka-stroyka-anim.webp") + ")" }} /></div>
      ) : null}
      <div className="offers-bar">
        <span id="offCount" className="sr" aria-live="polite" suppressHydrationWarning>{l.count}</span>
        <span className="bank-filter" id="bankFilter" hidden><span id="bankFilterName"></span><button type="button" id="bankFilterX" aria-label="Сбросить фильтр по банку">×</button></span>
        <span className="sort-label">
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4.5 13V3M1.8 5.7 4.5 3l2.7 2.7" /><path d="M11.5 3v10M8.8 10.3l2.7 2.7 2.7-2.7" /></svg>
          <span>По популярности</span>
        </span>
      </div>
      <div className="olist" id="bankList" dangerouslySetInnerHTML={{ __html: l.html }} />
      <div className="more-wrap" id="moreWrap" hidden={l.rest <= 0} suppressHydrationWarning><button type="button" className="pill pill-line" id="moreBtn" suppressHydrationWarning>{l.more}</button></div>
      <Disclosure />
    </section>
  );
}
