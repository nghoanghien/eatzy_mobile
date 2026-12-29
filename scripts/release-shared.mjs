// What the release scripts of Android and iPhone share.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

export const ROOT = path.resolve(import.meta.dirname, "..");
export const IS_WINDOWS = process.platform === "win32";

export const say = (text) => console.log(`\n▶ ${text}`);
export function stop(text) {
  console.error(`\n✖ ${text}\n  Xem docs/BUILD_RELEASE.md\n`);
  process.exit(1);
}

export function run(command, args, options = {}) {
  // A .bat file needs the shell, which in turn needs quotes around what has spaces
  const shell = /\.(bat|cmd)$/i.test(command);
  const quote = (text) => (/[\s&()=]/.test(text) ? `"${text}"` : text);
  // One line of text for the shell: Node warns about a list of arguments there
  if (shell)
    return spawnSync([command, ...args].map(quote).join(" "), {
      stdio: "inherit",
      shell,
      ...options,
    });
  return spawnSync(command, args, { stdio: "inherit", ...options });
}

/** The public settings of `.env`, which Metro writes into the app. `isSample`: the app runs on made up data. */
export function readPublicEnv({ isSample = false } = {}) {
  const file = path.join(ROOT, ".env");
  if (!existsSync(file)) stop("Chưa có file .env ở thư mục gốc. Chép từ .env.example rồi điền mã Mapbox.");
  const env = {};
  for (const line of readFileSync(file, "utf8").split(/\r?\n/)) {
    const [, name, value] = line.match(/^\s*(EXPO_PUBLIC_[A-Z_]+)\s*=\s*(.*?)\s*$/) ?? [];
    if (name) env[name] = value.replace(/^(["'])(.*)\1$/, "$2");
  }
  if (isSample) return { ...env, EXPO_PUBLIC_ENABLE_MOCK: "true" };
  if (!env.EXPO_PUBLIC_API_URL) stop("Thiếu EXPO_PUBLIC_API_URL trong .env.");
  if (env.EXPO_PUBLIC_ENABLE_MOCK === "true") stop("EXPO_PUBLIC_ENABLE_MOCK trong .env phải là false cho bản release.");
  if (!/^pk\.[\w-]{20,}\.[\w-]{10,}$/.test(env.EXPO_PUBLIC_MAPBOX_PUBLIC_TOKEN ?? ""))
    stop("EXPO_PUBLIC_MAPBOX_PUBLIC_TOKEN trong .env chưa phải mã thật (pk.…), bản đồ và tìm địa chỉ sẽ không chạy.");
  return env;
}

/**
 * Metro keeps what it once made of `.env`: a changed setting has to throw that away. `folder` is for a build that keeps
 * its cache apart from the others, below `tmp` in there.
 */
export function forgetOldEnv(env, folder) {
  const note = folder ? path.join(folder, "env") : path.join(ROOT, "node_modules", ".eatzy-release-env");
  const hash = createHash("sha256").update(JSON.stringify(env)).digest("hex");
  if (existsSync(note) && readFileSync(note, "utf8") === hash) return;
  rmSync(path.join(folder ? path.join(folder, "tmp") : tmpdir(), "metro-cache"), { recursive: true, force: true });
  writeFileSync(note, hash);
}
