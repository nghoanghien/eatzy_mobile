// Makes the pictures of the patterns from apps/<app>/assets/pattern/pattern.svg, with the Edge or Chrome of this computer.
//   node scripts/patterns.mjs [app …]
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";

const ROOT = path.resolve(import.meta.dirname, "..");
const APPS = ["driver", "restaurant"];
const BROWSERS = [
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
];
const SHAPES = { tall: [687, 1024], wide: [1024, 687] };
/** Drawn larger than the pattern is, for the sharp screens of phones. */
const SCALE = 1.5;

/** Draws one of the two on a canvas, and leaves it in the page as a JPEG. */
const pageOf = (svg, [width, height], other) => {
  const only = svg
    .replace(/viewBox="[^"]+"/, `viewBox="0 0 ${width} ${height}" width="${width * SCALE}" height="${height * SCALE}"`)
    .replace("</defs>", `<style>#${other} { display: none }</style></defs>`);
  return `<body><script>
    const image = new Image();
    image.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = ${Math.round(width * SCALE)};
      canvas.height = ${Math.round(height * SCALE)};
      canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
      document.body.textContent = canvas.toDataURL("image/jpeg", 0.82);
    };
    image.src = "data:image/svg+xml;base64,${Buffer.from(only).toString("base64")}";
  </script></body>`;
};

const browser = BROWSERS.find(existsSync);
if (!browser) throw new Error("Neither Edge nor Chrome was found.");
const names = process.argv.slice(2);
const temp = mkdtempSync(path.join(tmpdir(), "eatzy-patterns-"));
try {
  for (const app of names.length ? names : APPS) {
    const folder = path.join(ROOT, "apps", app, "assets", "pattern");
    const svg = readFileSync(path.join(folder, "pattern.svg"), "utf8");
    for (const [shape, size] of Object.entries(SHAPES)) {
      const page = path.join(temp, "pattern.html");
      writeFileSync(page, pageOf(svg, size, shape === "tall" ? "wide" : "tall"));
      const args = ["--headless", "--disable-gpu", `--user-data-dir=${path.join(temp, "profile")}`];
      args.push("--virtual-time-budget=10000", "--dump-dom", pathToFileURL(page).href);
      const { stdout } = spawnSync(browser, args, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
      const picture = /data:image\/jpeg;base64,([A-Za-z0-9+/=]+)<\/body>/.exec(stdout ?? "")?.[1];
      if (!picture) throw new Error(`${app}/${shape}.jpg was not made.`);
      writeFileSync(path.join(folder, `${shape}.jpg`), Buffer.from(picture, "base64"));
    }
    console.log(`${app}: done`);
  }
} finally {
  rmSync(temp, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
}
