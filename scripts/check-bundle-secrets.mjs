// Verifica, depois de `npm run build`, que nada do Claude chega ao navegador (secção 5.1.1):
// nem a chave, nem o nome da variável, nem o SDK.
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

const dir = path.resolve(import.meta.dirname, "../.next/static");
const FORBIDDEN = [/ANTHROPIC_API_KEY/, /sk-ant-[a-zA-Z0-9]/, /api\.anthropic\.com/, /@anthropic-ai\/sdk/, /anthropic-version/];
if (process.env.ANTHROPIC_API_KEY) FORBIDDEN.push(new RegExp(process.env.ANTHROPIC_API_KEY.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));

function* files(d) {
  for (const name of readdirSync(d)) {
    const p = path.join(d, name);
    if (statSync(p).isDirectory()) yield* files(p);
    else if (/\.(js|css|html|json|txt|map)$/.test(name)) yield p;
  }
}

let checked = 0;
const found = [];
try {
  for (const f of files(dir)) {
    checked++;
    const text = readFileSync(f, "utf8");
    for (const re of FORBIDDEN) if (re.test(text)) found.push(`${path.relative(dir, f)}: ${re}`);
  }
} catch {
  console.error("Não encontrei .next/static. Corre primeiro: npm run build");
  process.exit(2);
}
if (found.length) {
  console.error(`Encontrado no código do navegador:\n${found.join("\n")}`);
  process.exit(1);
}
console.log(`OK: ${checked} ficheiros do navegador sem chave nem SDK do Claude.`);
