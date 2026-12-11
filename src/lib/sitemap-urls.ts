import { guides, lenders, liveCities, servicePath, cityUrlSlug, isTypeIndexable, site, types } from "./content";
import { isGuideIndexable, lenderBlockers } from "./eligibility";

/**
 * Только канонические индексируемые страницы. Пока site.indexing = false — пусто.
 * Формы, фильтры, параметры, черновики и тонкие страницы не включаются.
 * Городские версии услуг (/ipoteka/kazan/) попадают сюда только вместе с индексируемой базовой страницей вида.
 */
export function sitemapPaths(): string[] {
  if (!site.indexing) return [];
  const out = ["/", "/gid/", "/kalkulyator/", "/o-proekte/", "/kontakty/", "/pravovaya-informatsiya/"];
  types.forEach((t) => {
    if (!isTypeIndexable(t.id)) return;
    out.push("/" + t.slug + "/");
    liveCities.filter((c) => cityUrlSlug(c)).forEach((c) => out.push(servicePath(t.slug, c)));
  });
  lenders.forEach((l) => { if (lenderBlockers(l).length === 0) out.push("/banki/" + l.slug + "/"); });
  guides.forEach((g) => { if (isGuideIndexable(g, site)) out.push("/gid/" + g.slug + "/"); });
  return out;
}
