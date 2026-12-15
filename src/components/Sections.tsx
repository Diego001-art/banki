import { catalog, render, t } from "@/lib/content";
import { today } from "@/lib/eligibility";

export function BanksGrid({ cityId }: { cityId: string }) {
  const cat = catalog();
  return (
    <section className="sec wrap" id="banks">
      <div className="sec-head" data-reveal>
        <h2 data-t="banks.title">{t("banks.title")}</h2>
        <p data-t="banks.text">{t("banks.text")}</p>
      </div>
      <div className="bgrid" id="bankGrid" dangerouslySetInnerHTML={{ __html: render().banks(cat, cityId, null, today()) }} />
    </section>
  );
}

export function About() {
  return (
    <section className="sec wrap" id="about">
      <div className="panel about" data-reveal>
        <h2 data-t="about.title">{t("about.title")}</h2>
        <div className="about-txt">
          <p data-t="about.p1">{t("about.p1")}</p>
          <p data-t="about.p2">{t("about.p2")}</p>
        </div>
      </div>
    </section>
  );
}
