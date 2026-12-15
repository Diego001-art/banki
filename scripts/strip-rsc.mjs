// Удаляет RSC-файлы index.txt из статической сборки: сайт не использует клиентскую навигацию Next
// (нет next/link и router), браузер их не запрашивает, а весят они ~40% сборки.
import fs from "node:fs";
import path from "node:path";
let n = 0, bytes = 0;
(function walk(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) walk(p);
    else if (e.name === "index.txt") { bytes += fs.statSync(p).size; fs.unlinkSync(p); n++; }
  }
})("out");
console.log(`RSC: удалено ${n} index.txt, ${(bytes / 1048576).toFixed(0)} МБ`);
