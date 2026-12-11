import { cities, t, types } from "@/lib/content";
import { asset, href, typeHref } from "@/lib/paths";
import { SiteLogo } from "./Logo";

const NAV: [string, string][] = [
  ["cash", "Кредит наличными"], ["card", "Кредитные карты"], ["mortgage", "Ипотека"], ["auto", "Автокредиты"],
  ["debit", "Дебетовые карты"], ["pledge", "Под залог"], ["deposit", "Вклады"],
];
const MORE: [string, string][] = [["micro", "Микрозаймы"], ["business", "Услуги для бизнеса"]];
const slugOf = (id: string) => types.find((x) => x.id === id)!.slug;

/** Город в шапке до работы скрипта — Москва либо город страницы. */
export function Header({ cityName, citySlug }: { cityName: string; citySlug?: string }) {
  const logo = t("logo");
  return (
    <>
      <header className="top" id="top">
        <div className="wrap top-in">
          <a className="logo" href={href("/")} aria-label="На главную" data-i="logo">
            <SiteLogo src={logo ? asset(logo) : ""} />
          </a>
          <nav className="nav" aria-label="Основное меню">
            {NAV.map(([id, name]) => (
              <a key={id} href={typeHref(slugOf(id), citySlug)} data-type={id} data-type-link={slugOf(id)}>{name}</a>
            ))}
            <div className="nav-more">
              <button type="button" className="nav-more-btn" aria-haspopup="true" aria-expanded="false" aria-controls="navMore">
                Ещё
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
              </button>
              <ul className="nav-dd" id="navMore">
                {MORE.map(([id, name]) => (<li key={id}><a href={typeHref(slugOf(id), citySlug)} data-type-link={slugOf(id)}>{name}</a></li>))}
              </ul>
            </div>
          </nav>
          <div className="top-act">
            <button type="button" className="city-chip" id="cityBtn" aria-label="Выбрать город" aria-haspopup="dialog" aria-expanded="false">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M12 22s7-7.5 7-12a7 7 0 1 0-14 0c0 4.5 7 12 7 12z" /><circle cx="12" cy="10" r="2.5" /></svg>
              <span data-city="name" suppressHydrationWarning>{cityName}</span>
            </button>
            <button type="button" className="burger" id="burger" aria-label="Открыть меню" aria-expanded="false" aria-controls="mnav"><span></span><span></span></button>
          </div>
        </div>
      </header>
      <div className="mnav" id="mnav" aria-hidden="true">
        <nav aria-label="Мобильное меню">
          {NAV.map(([id, name]) => (
            <a key={id} href={typeHref(slugOf(id), citySlug)} data-type={id} data-type-link={slugOf(id)}>{name}</a>
          ))}
          <a href={href("/kalkulyator/")} data-anchor="calc">Калькулятор</a>
          {MORE.map(([id, name]) => (<a key={id} href={typeHref(slugOf(id), citySlug)} data-type-link={slugOf(id)}>{name}</a>))}
        </nav>
        <div className="mnav-foot"><button type="button" className="pill pill-soft" id="mCity">Город: <span data-city="name" suppressHydrationWarning>{cityName}</span></button></div>
      </div>
    </>
  );
}
export const defaultCity = () => cities.find((c) => c.id === "moscow") ?? cities[0];
