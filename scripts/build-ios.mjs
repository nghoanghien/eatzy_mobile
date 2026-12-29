// Builds the release app for iPhone and puts it on the phone that is connected, or on a simulator. Needs a Mac with Xcode.
//   pnpm release:ios customer                one app
//   pnpm release:ios all                     the four of them, one after the other
//   --simulator    on the simulator that is open, no Apple account needed
//   --ipad         on the iPad instead of the iPhone (also together with --simulator)
//   --sample       with made up data instead of the server
//   --clean        makes the ios folder again (after a change of app.json, plugins or native libraries)
//   --no-install   only builds
// Everything is explained in docs/IPHONE_DEMO.md.
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { ROOT, forgetOldEnv, readPublicEnv, run, say, stop } from "./release-shared.mjs";

const APPS = {
  customer: { scheme: "EatzyCustomer" },
  driver: { scheme: "EatzyDriver" },
  restaurant: { scheme: "EatzyRestaurant" },
  "super-admin": { scheme: "EatzySuperAdmin" },
};

const read = (command, args) => spawnSync(command, args, { encoding: "utf8" }).stdout ?? "";

/** The Apple account that is signed in to Xcode. A free one is enough. */
function findTeam() {
  if (process.env.EATZY_IOS_TEAM) return process.env.EATZY_IOS_TEAM;
  // The name of the list depends on the version of Xcode
  const lists = ["IDEProvisioningTeamByIdentifier", "IDEProvisioningTeams"];
  const teams = lists.flatMap((name) => [
    ...read("defaults", ["read", "com.apple.dt.Xcode", name]).matchAll(/teamID = "?(\w+)/g),
  ]);
  const ids = [...new Set(teams.map(([, id]) => id))];
  if (ids.length === 0) stop("Xcode chưa đăng nhập Apple ID: Xcode → Settings → Accounts → dấu +.");
  if (ids.length > 1)
    stop(`Xcode có ${ids.length} tài khoản (${ids.join(", ")}). Chọn một: EATZY_IOS_TEAM=<mã> pnpm release:ios …`);
  return ids[0];
}

/** The iPhone or the iPad that trusts this Mac; both may be there at the same time. */
function findDevice(kind) {
  const file = path.join(ROOT, "node_modules", ".eatzy-phones.json");
  spawnSync("xcrun", ["devicectl", "list", "devices", "--json-output", file], {
    stdio: "ignore",
  });
  const all = existsSync(file) ? (JSON.parse(readFileSync(file, "utf8")).result?.devices ?? []) : [];
  const devices = all.filter(
    ({ hardwareProperties: { deviceType, reality }, connectionProperties: { pairingState } }) =>
      deviceType === kind && reality !== "simulated" && pairingState === "paired",
  );
  if (devices.length !== 1)
    stop(`Thấy ${devices.length} ${kind} đã tin cậy máy Mac này (cần đúng 1). Cắm cáp, mở khoá, bấm Tin cậy.`);
  const [{ hardwareProperties, deviceProperties }] = devices;
  if (deviceProperties?.developerModeStatus === "disabled")
    stop(`${kind} chưa bật Chế độ nhà phát triển: Cài đặt → Quyền riêng tư & Bảo mật → Chế độ nhà phát triển.`);
  return hardwareProperties.udid;
}

function findSimulator(kind) {
  const devices = Object.values(
    JSON.parse(read("xcrun", ["simctl", "list", "devices", "booted", "--json"])).devices,
  ).flat();
  const device = devices.find(({ name }) => name.startsWith(kind));
  return (
    device?.udid ?? stop(`Chưa mở máy ảo ${kind} nào. Chạy \`open -a DeviceHub\`, chọn một ${kind} ở cột trái rồi bấm Start.`)
  );
}

/** A free account cannot use an id that another one has taken: then it needs a beginning of its own. */
function makeProject(app, { env: given, isClean }) {
  const folder = path.join(ROOT, "apps", app);
  const ios = path.join(folder, "ios");
  const note = path.join(ios, ".eatzy-id");
  const last = existsSync(note) ? readFileSync(note, "utf8") : null;
  // The one of the last time, so that it does not have to be given again
  const prefix = given.EATZY_IOS_ID ?? last ?? "com.eatzy";
  const env = { ...given, EATZY_IOS_ID: prefix };
  const isSame = last === prefix;
  if (isClean || !isSame || !existsSync(path.join(ios, "Podfile.lock"))) {
    say(`${app}: tạo thư mục ios`);
    const cli = path.join(ROOT, "node_modules", "expo", "bin", "cli");
    if (
      run(process.execPath, [cli, "prebuild", "--platform", "ios", "--no-install", "--clean"], { cwd: folder, env })
        .status !== 0
    )
      stop(`${app}: không tạo được thư mục ios.`);
    writeFileSync(note, prefix);
  }
  // Always: it also makes files inside node_modules, which `pnpm install` takes away
  if (run("pod", ["install", "--silent"], { cwd: ios, env }).status !== 0)
    stop(`${app}: pod install bị lỗi (brew install cocoapods).`);
  return ios;
}

function build(app, { env, isClean, isSimulator, target, team }) {
  const ios = makeProject(app, { env, isClean });
  const { scheme } = APPS[app];
  const output = path.join(ios, "build", isSimulator ? "simulator" : "phone");
  const log = path.join(ios, "build.log");
  say(`${app}: build bản release (lần đầu khoảng 3 đến 6 phút)`);
  const args = ["-workspace", `${scheme}.xcworkspace`, "-scheme", scheme, "-configuration", "Release"];
  args.push("-derivedDataPath", output, "-destination", `id=${target}`, "COMPILER_INDEX_STORE_ENABLE=NO", "-quiet");
  if (isSimulator) args.push("CODE_SIGNING_ALLOWED=NO");
  else
    args.push(
      "-allowProvisioningUpdates",
      "-allowProvisioningDeviceRegistration",
      `DEVELOPMENT_TEAM=${team}`,
      "CODE_SIGN_STYLE=Automatic",
    );
  const done = spawnSync("xcodebuild", [...args, "build"], {
    cwd: ios,
    env,
    encoding: "utf8",
    maxBuffer: 1 << 28,
  });
  writeFileSync(log, `${done.stdout}\n${done.stderr}`);
  if (done.status !== 0) {
    const errors = `${done.stdout}\n${done.stderr}`.split("\n").filter((line) => /(^|\s)(fatal )?error: /.test(line));
    stop(`${app}: build bị lỗi, xem ${path.relative(ROOT, log)}\n  ${[...new Set(errors)].slice(0, 8).join("\n  ")}`);
  }
  return path.join(output, "Build/Products", `Release-iphone${isSimulator ? "simulator" : "os"}`, `${scheme}.app`);
}

function install(app, file, { isSimulator, target }) {
  say(`${app}: cài`);
  const args = isSimulator
    ? ["simctl", "install", target, file]
    : ["devicectl", "device", "install", "app", "--device", target, file];
  if (run("xcrun", args).status !== 0)
    stop(`${app}: không cài được. Apple ID miễn phí chỉ cho 3 app cùng lúc trên một máy: xoá bớt một app rồi thử lại.`);
}

const args = process.argv.slice(2).filter((arg) => arg !== "--");
const flags = args.filter((arg) => arg.startsWith("--"));
const names = args.filter((arg) => !arg.startsWith("--"));
const apps = names.includes("all") ? Object.keys(APPS) : names;
const unknown = [
  ...apps.filter((name) => !APPS[name]),
  ...flags.filter((flag) => !/^--(simulator|ipad|sample|clean|no-install)$/.test(flag)),
];
if (process.platform !== "darwin") stop("Chỉ build được trên máy Mac có Xcode.");
if (apps.length === 0 || unknown.length > 0)
  stop(
    `${unknown.length ? `Không hiểu: ${unknown.join(", ")}. ` : ""}Dùng: pnpm release:ios <${Object.keys(APPS).join("|")}|all>`,
  );
if (!existsSync(path.join(ROOT, "node_modules", "expo"))) stop("Chưa cài thư viện. Chạy pnpm install trước.");

const isSimulator = flags.includes("--simulator");
const kind = flags.includes("--ipad") ? "iPad" : "iPhone";
const publicEnv = readPublicEnv({ isSample: flags.includes("--sample") });
const options = {
  env: {
    ...process.env,
    ...publicEnv,
    NODE_ENV: "production",
    EXPO_NO_TELEMETRY: "1",
    CI: "1",
    LANG: "en_US.UTF-8",
  },
  isClean: flags.includes("--clean"),
  isSimulator,
  target: isSimulator ? findSimulator(kind) : findDevice(kind),
  team: isSimulator ? null : findTeam(),
};
forgetOldEnv(publicEnv);
for (const app of apps) {
  const file = build(app, options);
  if (!flags.includes("--no-install")) install(app, file, options);
  say(`${app}: xong`);
}
