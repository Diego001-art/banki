import { asset } from "@/lib/paths";
import { fill, type TextVars } from "./PageText";

/** SEO-блок страницы продукта: текст с городом и фото города (меняются скриптом при выборе города). */
export function CitySeo({ h2, text, v, cityName, banner, cityId }: { h2: string; text: string[]; v: TextVars; cityName: string; banner: string; cityId: string }) {
  return (
    <section className="sec wrap">
      <div className="panel cseo" data-reveal>
        <div className="cseo-txt">
          <h2>{fill(h2, v, true)}</h2>
          {text.map((p, i) => <p key={i}>{fill(p, v, true)}</p>)}
        </div>
        <div className="cseo-img">
          <img src={asset(banner)} alt={cityName} data-city-img={cityId} loading="lazy" decoding="async" suppressHydrationWarning />
        </div>
      </div>
    </section>
  );
}
