// Puts the page with the web app's toasts (the real `sileo`) into one string: page.generated.ts
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";
import { build } from "esbuild";
import subsetFont from "subset-font";

const here = import.meta.dirname;
const require = createRequire(import.meta.url);

// Only the letters of English and Vietnamese, so that the page needs no files and stays small
const range = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => String.fromCodePoint(from + i)).join("");
const LETTERS =
  range(0x20, 0x7e) + range(0xa0, 0x17f) + "ƠơƯư" + range(0x1ea0, 0x1ef9) + "\u0300\u0301\u0303\u0309\u0323–—‘’“”•…₫→";
const inter = (folder) => require.resolve(`@expo-google-fonts/inter/${folder}/Inter_${folder}.ttf`);
const FONTS = [
  ["Inter", 400, inter("400Regular")],
  ["Inter", 500, inter("500Medium")],
  ["Inter", 600, inter("600SemiBold")],
  ["Inter", 700, inter("700Bold")],
  ["Antonio", 700, path.join(here, "../fonts/Antonio/Antonio-Bold.ttf")],
];
const fontFaces = await Promise.all(
  FONTS.map(async ([family, weight, file]) => {
    const woff2 = await subsetFont(readFileSync(file), LETTERS, { targetFormat: "woff2" });
    return `@font-face{font-family:${family};font-weight:${weight};src:url(data:font/woff2;base64,${woff2.toString("base64")}) format("woff2")}`;
  }),
);

const { outputFiles } = await build({
  entryPoints: [path.join(here, "src/main.tsx")],
  bundle: true,
  minify: true,
  write: false,
  format: "iife",
  jsx: "automatic",
  target: "chrome100",
  define: { "process.env.NODE_ENV": '"production"' },
  legalComments: "none",
});

const temp = mkdtempSync(path.join(tmpdir(), "toast-page-"));
const cssFile = path.join(temp, "page.css");
execFileSync(
  process.execPath,
  [require.resolve("tailwindcss/lib/cli.js"), "-i", "src/page.css", "-o", cssFile, "--minify"],
  {
    cwd: here,
    stdio: "inherit",
  },
);
const css = readFileSync(cssFile, "utf8");
rmSync(temp, { recursive: true });

const js = outputFiles[0].text.replaceAll("</script", "<\\/script");
const html = `<!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no"><style>${fontFaces.join("")}${css}</style></head><body><div id="root"></div><script>${js}</script></body></html>`;

writeFileSync(
  path.join(here, "page.generated.ts"),
  `// Made by \`pnpm --filter @repo/toast-page build\`. Do not edit.\nexport const pageHtml: string = ${JSON.stringify(html)};\n`,
);
console.log(`page.generated.ts: ${Math.round(html.length / 1024)} KB`);
