// Builds the release APK of one or more apps and installs it on the phone that is connected.
//   pnpm release:android customer            one app
//   pnpm release:android all                 the four of them, one after the other
//   --clean        makes the android folder again (after a change of app.json, plugins or native libraries)
//   --no-install   only builds
//   --demo         another app next to the real one, with sample data only: nothing in it reaches the server
//   --arch=x86_64  for an emulator (phones: arm64-v8a, the default)
// Everything is explained in docs/BUILD_RELEASE.md.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const IS_WINDOWS = process.platform === "win32";
/** `cx`: folder of the C++ build inside node_modules. Short, as Windows allows 260 characters for a path. */
const APPS = {
  customer: { id: "com.eatzy.customer", cx: ".cx", demo: "Demo Customer" },
  driver: { id: "com.eatzy.driver", cx: ".cxd", demo: "Demo Driver" },
  restaurant: { id: "com.eatzy.restaurant", cx: ".cxr", demo: "Demo Restaurant" },
  "super-admin": { id: "com.eatzy.superadmin", cx: ".cxa", demo: "Demo Admin" },
};
/** What only the demo apps need. Metro keeps its cache there too, so that the real ones do not lose theirs. */
const DEMO = path.join(ROOT, "node_modules", ".eatzy-demo");
/** An address that does not exist, in case something asks past the sample data. */
const DEMO_ENV = {
  EXPO_PUBLIC_ENABLE_MOCK: "true",
  EXPO_PUBLIC_API_URL: "https://demo.invalid",
  EXPO_PUBLIC_WS_URL: "wss://demo.invalid",
};

const say = (text) => console.log(`\n▶ ${text}`);
function stop(text) {
  console.error(`\n✖ ${text}\n  Xem docs/BUILD_RELEASE.md\n`);
  process.exit(1);
}

function run(command, args, options = {}) {
  // A .bat file needs the shell, which in turn needs quotes around what has spaces
  const shell = /\.(bat|cmd)$/i.test(command);
  const quote = (text) => (/[\s&()=]/.test(text) ? `"${text}"` : text);
  // One line of text for the shell: Node warns about a list of arguments there
  if (shell) return spawnSync([command, ...args].map(quote).join(" "), { stdio: "inherit", shell, ...options });
  return spawnSync(command, args, { stdio: "inherit", ...options });
}

/** The public settings of `.env`, which Metro writes into the app. */
function readPublicEnv() {
  const file = path.join(ROOT, ".env");
  if (!existsSync(file)) stop("Chưa có file .env ở thư mục gốc. Chép từ .env.example rồi điền mã Mapbox.");
  const env = {};
  for (const line of readFileSync(file, "utf8").split(/\r?\n/)) {
    const [, name, value] = line.match(/^\s*(EXPO_PUBLIC_[A-Z_]+)\s*=\s*(.*?)\s*$/) ?? [];
    if (name) env[name] = value.replace(/^(["'])(.*)\1$/, "$2");
  }
  if (!env.EXPO_PUBLIC_API_URL) stop("Thiếu EXPO_PUBLIC_API_URL trong .env.");
  if (env.EXPO_PUBLIC_ENABLE_MOCK === "true") stop("EXPO_PUBLIC_ENABLE_MOCK trong .env phải là false cho bản release.");
  if (!/^pk\.[\w-]{20,}\.[\w-]{10,}$/.test(env.EXPO_PUBLIC_MAPBOX_PUBLIC_TOKEN ?? ""))
    stop("EXPO_PUBLIC_MAPBOX_PUBLIC_TOKEN trong .env chưa phải mã thật (pk.…), bản đồ và tìm địa chỉ sẽ không chạy.");
  return env;
}

function javaVersion(home) {
  const java = path.join(home, "bin", IS_WINDOWS ? "java.exe" : "java");
  if (!existsSync(java)) return null;
  return spawnSync(java, ["-version"], { encoding: "utf8" }).stderr?.match(/version "(\d+)/)?.[1] ?? null;
}

/** JDK 17, wherever it is; JAVA_HOME often names another one. */
function findJava() {
  const folders = IS_WINDOWS
    ? ["Java", "Eclipse Adoptium", "Microsoft", "Zulu", "Amazon Corretto"].map((name) =>
        path.join("C:\\Program Files", name),
      )
    : ["/Library/Java/JavaVirtualMachines", "/usr/lib/jvm"];
  const homes = [process.env.JAVA17_HOME, process.env.JAVA_HOME].filter(Boolean);
  for (const folder of folders.filter(existsSync))
    for (const name of readdirSync(folder).filter((entry) => entry.includes("17")))
      homes.push(path.join(folder, name), path.join(folder, name, "Contents", "Home"));
  return (
    homes.find((home) => javaVersion(home) === "17") ?? stop("Không thấy JDK 17. Cài JDK 17 hoặc đặt biến JAVA17_HOME.")
  );
}

function findSdk() {
  const usual = IS_WINDOWS
    ? path.join(process.env.LOCALAPPDATA ?? "", "Android", "Sdk")
    : path.join(homedir(), process.platform === "darwin" ? "Library/Android/sdk" : "Android/Sdk");
  const sdk = [process.env.ANDROID_HOME, process.env.ANDROID_SDK_ROOT, usual].find(
    (folder) => folder && existsSync(folder),
  );
  return sdk ?? stop("Không thấy Android SDK. Cài Android Studio hoặc đặt biến ANDROID_HOME.");
}

/** Metro keeps what it once made of `.env`: a changed setting has to throw that away. */
function forgetOldEnv(env, isDemo) {
  const note = isDemo ? path.join(DEMO, "env") : path.join(ROOT, "node_modules", ".eatzy-release-env");
  const hash = createHash("sha256").update(JSON.stringify(env)).digest("hex");
  if (existsSync(note) && readFileSync(note, "utf8") === hash) return;
  rmSync(path.join(isDemo ? path.join(DEMO, "tmp") : tmpdir(), "metro-cache"), { recursive: true, force: true });
  writeFileSync(note, hash);
}

/** Another id and another name than the real app, for Gradle. */
function demoSettings(app) {
  const res = path.join(DEMO, app, "res");
  mkdirSync(path.join(res, "values"), { recursive: true });
  writeFileSync(
    path.join(res, "values", "strings.xml"),
    `<resources><string name="app_name">${APPS[app].demo}</string></resources>\n`,
  );
  return `p.android.defaultConfig.applicationIdSuffix = '.demo'
    p.android.sourceSets.release.res.srcDir '${res.replaceAll("\\", "/")}'`;
}

function build(app, { env, arch, isClean, isDemo }) {
  const folder = path.join(ROOT, "apps", app);
  const android = path.join(folder, "android");
  if (isClean || !existsSync(path.join(android, "app", "build.gradle"))) {
    say(`${app}: tạo thư mục android`);
    const cli = path.join(ROOT, "node_modules", "expo", "bin", "cli");
    const args = [cli, "prebuild", "--platform", "android", "--no-install", ...(isClean ? ["--clean"] : [])];
    if (run(process.execPath, args, { cwd: folder, env }).status !== 0) stop(`${app}: không tạo được thư mục android.`);
  }

  // Gradle does not know that these depend on .env
  rmSync(path.join(android, "app/build/generated/assets/createBundleReleaseJsAndAssets"), {
    recursive: true,
    force: true,
  });
  rmSync(path.join(android, "app/build/intermediates/incremental/packageRelease"), { recursive: true, force: true });

  const staging = path.join(ROOT, "node_modules", APPS[app].cx).replaceAll("\\", "/");
  const init = path.join(ROOT, "node_modules", `.eatzy-${app}.gradle`);
  writeFileSync(
    init,
    `allprojects { p ->
  p.plugins.withId('com.android.application') {
    p.android.externalNativeBuild.cmake.buildStagingDirectory = new File('${staging}')
    ${isDemo ? demoSettings(app) : ""}
    // The C++ of the app includes what is generated for the libraries. In a fresh clone it would be looked for too early
    p.tasks.matching { it.name.startsWith('configureCMake') }.configureEach { task ->
      p.rootProject.subprojects.each { library ->
        task.dependsOn(library.tasks.matching { it.name == 'generateCodegenArtifactsFromSchema' })
      }
    }
  }
}
`,
  );

  say(`${app}: build bản ${isDemo ? "demo" : "release"} (lần đầu có thể rất lâu)`);
  const gradle = path.join(android, IS_WINDOWS ? "gradlew.bat" : "gradlew");
  const done = run(
    gradle,
    [
      ":app:assembleRelease",
      "-I",
      init,
      "-x",
      "lintVitalRelease",
      "--console=plain",
      "--no-daemon",
      "--no-parallel",
      "--max-workers=2",
      `-PreactNativeArchitectures=${arch}`,
      "-Dorg.gradle.jvmargs=-Xmx3072m -XX:MaxMetaspaceSize=768m",
      "-Pkotlin.daemon.jvmargs=-Xmx1024m",
    ],
    { cwd: android, env },
  );
  if (done.status !== 0) stop(`${app}: build bị lỗi. Kéo lên tìm dòng "What went wrong".`);

  const apk = path.join(ROOT, "apk", `eatzy-${app}${isDemo ? "-demo" : ""}.apk`);
  mkdirSync(path.dirname(apk), { recursive: true });
  copyFileSync(path.join(android, "app/build/outputs/apk/release/app-release.apk"), apk);
  say(`${app}: xong, file ở ${path.relative(ROOT, apk)}`);
  return apk;
}

function install(app, apk, sdk, isDemo) {
  const adb = path.join(sdk, "platform-tools", IS_WINDOWS ? "adb.exe" : "adb");
  if (!existsSync(adb)) return say("Không thấy adb, hãy chép file APK qua điện thoại để cài.");
  const phones = (spawnSync(adb, ["devices"], { encoding: "utf8" }).stdout ?? "").match(/\tdevice\b/g)?.length ?? 0;
  if (phones !== 1)
    return say(`Có ${phones} điện thoại đang nối (cần đúng 1), chưa cài. Tự cài: adb install -r "${apk}"`);
  say(`${app}: cài lên điện thoại`);
  if (run(adb, ["install", "-r", apk]).status !== 0)
    stop(
      `${app}: không cài được. Nếu báo UPDATE_INCOMPATIBLE: adb uninstall ${APPS[app].id}${isDemo ? ".demo" : ""} rồi cài lại (mất dữ liệu đăng nhập).`,
    );
}

const args = process.argv.slice(2).filter((arg) => arg !== "--");
const flags = args.filter((arg) => arg.startsWith("--"));
const names = args.filter((arg) => !arg.startsWith("--"));
const apps = names.includes("all") ? Object.keys(APPS) : names;
const unknown = [
  ...apps.filter((name) => !APPS[name]),
  ...flags.filter((flag) => !/^--(clean|no-install|demo|arch=.+)$/.test(flag)),
];
if (apps.length === 0 || unknown.length > 0)
  stop(
    `${unknown.length ? `Không hiểu: ${unknown.join(", ")}. ` : ""}Dùng: pnpm release:android <${Object.keys(APPS).join("|")}|all>`,
  );
if (!existsSync(path.join(ROOT, "node_modules", "expo"))) stop("Chưa cài thư viện. Chạy pnpm install trước.");
if (IS_WINDOWS && ROOT.length > 45)
  console.warn(
    `\n⚠ Đường dẫn repo dài ${ROOT.length} ký tự, Windows có thể báo "Filename longer than 260 characters". Nên để ở chỗ ngắn hơn.`,
  );

const isDemo = flags.includes("--demo");
const publicEnv = { ...readPublicEnv(), ...(isDemo ? DEMO_ENV : {}) };
if (isDemo) mkdirSync(path.join(DEMO, "tmp"), { recursive: true });
const sdk = findSdk();
const env = {
  ...process.env,
  ...publicEnv,
  JAVA_HOME: findJava(),
  ANDROID_HOME: sdk,
  NODE_ENV: "production",
  EXPO_NO_TELEMETRY: "1",
  // Without it Metro looks for the first file of the app in the root of the repo
  EXPO_NO_METRO_WORKSPACE_ROOT: "1",
  CI: "1",
  ...(isDemo ? { TEMP: path.join(DEMO, "tmp"), TMP: path.join(DEMO, "tmp"), TMPDIR: path.join(DEMO, "tmp") } : {}),
};
forgetOldEnv(publicEnv, isDemo);
const arch = flags.find((flag) => flag.startsWith("--arch="))?.slice("--arch=".length) ?? "arm64-v8a";
for (const app of apps) {
  const apk = build(app, { env, arch, isClean: flags.includes("--clean"), isDemo });
  if (!flags.includes("--no-install")) install(app, apk, sdk, isDemo);
}
