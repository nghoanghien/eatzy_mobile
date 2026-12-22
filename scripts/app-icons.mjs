// Makes the PNG files of the app icons from apps/<app>/assets/icon/icon.svg, with the Edge or Chrome of this computer.
//   node scripts/app-icons.mjs [app …]
// Afterwards: pnpm release:android <app> --clean, as the icons are part of the android folder.
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";

const ROOT = path.resolve(import.meta.dirname, "..");
const APPS = ["customer", "driver", "restaurant", "super-admin"];
const SIZE = 1024;
const BROWSERS = [
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
];

/** Only the part that Android shows: other places have no edge to cut off. */
const CROP = 'viewBox="18 18 72 72"';
const FILES = {
  "icon.png": (svg) => svg.replace(/viewBox="[^"]+"/, CROP),
  "background.png": (svg) => svg.replace("</defs>", "<style>#mark { display: none }</style></defs>"),
  "foreground.png": (svg) => svg.replace("</defs>", "<style>#back { display: none }</style></defs>"),
};

const browser = BROWSERS.find(existsSync);
if (!browser) throw new Error("Neither Edge nor Chrome was found.");
const names = process.argv.slice(2);
const temp = mkdtempSync(path.join(tmpdir(), "eatzy-icons-"));
try {
  for (const app of names.length ? names : APPS) {
    const folder = path.join(ROOT, "apps", app, "assets", "icon");
    const svg = readFileSync(path.join(folder, "icon.svg"), "utf8");
    for (const [file, change] of Object.entries(FILES)) {
      const page = path.join(temp, "icon.html");
      writeFileSync(
        page,
        `<style>body { margin: 0 } svg { display: block; width: ${SIZE}px; height: ${SIZE}px }</style>${change(svg)}`,
      );
      const out = path.join(folder, file);
      const args = ["--headless", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=1"];
      args.push(`--user-data-dir=${path.join(temp, "profile")}`, "--default-background-color=00000000");
      args.push(`--window-size=${SIZE},${SIZE}`, `--screenshot=${out}`, pathToFileURL(page).href);
      if (spawnSync(browser, args).status !== 0 || !existsSync(out)) throw new Error(`${app}/${file} was not made.`);
    }
    console.log(`${app}: done`);
  }
} finally {
  rmSync(temp, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
}
