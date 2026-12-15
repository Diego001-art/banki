import { cities, cityPath, t, types } from "@/lib/content";
import { href, typeHref } from "@/lib/paths";
import { Logo } from "./Logo";
import { disclosureText } from "./Disclosure";

export function Footer({ citySlug }: { citySlug?: string }) {
  return (
    <footer>
      <div className="wrap">
        <div className="foot-grid">
          <div className="foot-brand"><Logo /><p data-t="footer.brand">{t("footer.brand")}</p></div>
          <div className="foot-prod"><h4>Продукты</h4><ul>
            {types.map((x) => (
              <li key={x.id}><a href={typeHref(x.slug, citySlug)} data-type={x.id} data-type-link={x.slug}>{x.name}</a></li>
            ))}
          </ul></div>
          <div className="foot-city"><h4>Города</h4><ul className="foot-cities">
            {cities.filter((c) => c.indexStatus !== "archived").slice(0, 13).map((c) => (
              <li key={c.id}><a href={href(cityPath(c))}>{c.name}</a></li>
            ))}
          </ul></div>
          <div className="foot-serv"><h4>Сервис</h4><ul>
            <li><a href={typeHref("vklady", citySlug)} data-type-link="vklady">Вклады</a></li>
            <li><a href={href("/kalkulyator/")}>Калькулятор</a></li>
            <li><a href={href("/gid/")}>Гид</a></li>
            <li><a href={href("/o-proekte/")}>О проекте</a></li>
            <li><a href={href("/kontakty/")}>Контакты</a></li>
            <li><a href={href("/pravovaya-informatsiya/")}>Правовая информация</a></li>
          </ul></div>
        </div>
        <div className="foot-bottom">
          <p>Сервис не является банком и не выдаёт кредиты. {disclosureText()}</p>
          <span>© 2026 cashsoft.ru</span>
        </div>
      </div>
    </footer>
  );
}
