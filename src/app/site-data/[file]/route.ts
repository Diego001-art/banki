import { catalogJson } from "@/lib/content";
import { ccClient } from "@/components/CardStats";
import { dbClient } from "@/components/DepositsStats";
import { dcClient } from "@/components/DebitStats";
import { lnClient } from "@/components/LoansStats";
import { mtClient } from "@/components/MortgageStats";

/**
 * Статические JSON для браузера: out/site-data/catalog.json и out/site-data/stats-*.json.
 * Раньше эти данные встраивались в каждую страницу (и ещё дважды дублировались в RSC-пейлоаде).
 * Адреса с версией (?v=хэш) формируют layout.tsx и блоки статистики через lib/data-url.ts.
 */
export const dynamic = "force-static";
export const dynamicParams = false;

const FILES: Record<string, () => string> = {
  "catalog.json": catalogJson,
  "stats-cc.json": () => JSON.stringify(ccClient()),
  "stats-mt.json": () => JSON.stringify(mtClient()),
  "stats-ln.json": () => JSON.stringify(lnClient()),
  "stats-db.json": () => JSON.stringify(dbClient()),
  "stats-dc.json": () => JSON.stringify(dcClient()),
};

export function generateStaticParams() {
  return Object.keys(FILES).map((file) => ({ file }));
}

export async function GET(_req: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  const body = FILES[file]?.();
  if (body === undefined) return new Response("Not found", { status: 404 });
  return new Response(body, { headers: { "content-type": "application/json; charset=utf-8" } });
}
