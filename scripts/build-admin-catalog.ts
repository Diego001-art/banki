/**
 * Каталог для PHP-админки (out/admin/catalog.json): банки, услуги и какие услуги есть у каждого банка.
 * Строится при каждой сборке из тех же данных, что и сайт, поэтому устареть не может.
 * Запуск: после next build (postbuild).
 */
import fs from "node:fs";
import path from "node:path";
import { site, types, visibleLenders, publishedProducts } from "../src/lib/content";

const OUT = path.join("out", "admin");
if (!fs.existsSync(OUT)) {
  console.error("out/admin не найден: сначала выполните next build");
  process.exit(1);
}
const lenderTypes: Record<string, string[]> = {};
for (const l of visibleLenders) {
  const have = new Set(publishedProducts.filter((p) => p.lenderId === l.id).map((p) => p.productType));
  lenderTypes[l.id] = types.map((t) => t.id).filter((id) => have.has(id));
}
const catalog = {
  lenders: visibleLenders.map((l) => ({ id: l.id, name: l.name, kind: l.kind ?? "bank" })),
  types: types.map((t) => ({ id: t.id, name: t.name })),
  lenderTypes,
  disclosure: site.commercial.disclosure || null,
};
fs.writeFileSync(path.join(OUT, "catalog.json"), JSON.stringify(catalog, null, 2) + "\n");
console.log(`Каталог админки: банков ${catalog.lenders.length}, услуг ${catalog.types.length} → out/admin/catalog.json`);
