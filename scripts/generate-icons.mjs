// Gera os ícones PNG da PWA a partir de scripts/icon.svg (usa o Chromium do Playwright).
import { createRequire } from "node:module";
import { readFile } from "node:fs/promises";
import path from "node:path";

// Playwright vem do ambiente (não é dependência do projeto).
const { chromium } = createRequire(import.meta.url)("playwright");

const root = path.resolve(import.meta.dirname, "..");
const svg = await readFile(path.join(root, "scripts/icon.svg"), "utf8");
const out = (f) => path.join(root, "public/icons", f);

// [ficheiro, tamanho, margem (maskable precisa de zona segura), fundo]
const targets = [
  ["icon-192.png", 192, 0, "transparent"],
  ["icon-512.png", 512, 0, "transparent"],
  ["maskable-512.png", 512, 0.12, "#6B3E5E"],
  ["apple-touch-icon.png", 180, 0, "#6B3E5E"],
  ["badge-96.png", 96, 0, "transparent"],
];

const browser = await chromium.launch();
const page = await browser.newPage();
for (const [file, size, pad, bg] of targets) {
  const inner = Math.round(size * (1 - pad * 2));
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(
    `<html><body style="margin:0;background:${bg};display:grid;place-items:center;width:${size}px;height:${size}px">
      <div style="width:${inner}px;height:${inner}px">${svg.replace("<svg ", `<svg width="${inner}" height="${inner}" `)}</div>
    </body></html>`,
  );
  await page.screenshot({ path: out(file), omitBackground: bg === "transparent" });
  console.log("ícone gerado:", file);
}
await browser.close();
