import { createHash } from "node:crypto";
import { asset } from "./paths";

/**
 * Крупные данные для браузера (каталог, статистика регионов) лежат не в каждой странице, а в статических файлах
 * out/site-data/<имя>.json (их выдаёт маршрут src/app/site-data/[file]/route.ts). Адрес содержит версию по содержимому:
 * после выкладки браузер берёт свежий файл, а не старый из кэша. Папка не data/: там хостинг хранит referrals.json.
 */
export const hashOf = (s: string) => createHash("sha1").update(s).digest("hex").slice(0, 10);
const memo = new Map<string, string>();
/** Адрес файла site-data/<name>.json с версией. data — то, что в файл попадёт (JSON-строка или значение). */
export function dataUrl(name: string, data: unknown): string {
  let u = memo.get(name);
  if (!u) {
    u = asset("site-data/" + name + ".json") + "?v=" + hashOf(typeof data === "string" ? data : JSON.stringify(data));
    memo.set(name, u);
  }
  return u;
}
