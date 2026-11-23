const { getDefaultConfig } = require("expo/metro-config");
const { withNativeWind } = require("nativewind/metro");
const path = require("path");

const projectRoot = __dirname;
const monorepoRoot = path.resolve(projectRoot, "../..");

// Keep entry and asset paths consistent between SDK 52's native exporter and
// the development server; shared modules remain visible through watchFolders.
process.env.EXPO_NO_METRO_WORKSPACE_ROOT = "1";
process.env.EXPO_ROUTER_APP_ROOT = path.resolve(projectRoot, "app");

const config = getDefaultConfig(projectRoot);

// Transformed files hold the page folder of their app (EXPO_ROUTER_APP_ROOT), so the apps must not share them
config.cacheVersion = "restaurant";

config.watchFolders = [monorepoRoot];
// Gradle renames temporary directories mid-build; watching them can crash the
// Windows Metro watcher. Preserve Expo defaults and keep application TS visible.
const defaultBlockList = config.resolver.blockList;
config.resolver.blockList = [
  ...(Array.isArray(defaultBlockList) ? defaultBlockList : defaultBlockList ? [defaultBlockList] : []),
  /[\\/]apps[\\/]restaurant[\\/](android|ios)[\\/].*/,
  /[\\/]apps[\\/]restaurant[\\/]\.expo[\\/]baseline[\\/].*/,
];
config.resolver.nodeModulesPaths = [
  path.resolve(projectRoot, "node_modules"),
  path.resolve(monorepoRoot, "node_modules"),
];

// SDK 52's Metro resolver does not follow this package's public subpath export.
// Resolve only the declared, platform-independent validation entry through Node.
const defaultResolveRequest = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, moduleName, platform) => {
  // The `@/*` -> `src/*` alias of tsconfig, so that Metro and tsc agree
  if (moduleName.startsWith("@/")) {
    const target = path.resolve(projectRoot, "src", moduleName.slice(2));
    return (defaultResolveRequest ?? context.resolveRequest)(context, target, platform);
  }
  if (
    moduleName === "@repo/api/restaurant" ||
    moduleName.startsWith("@repo/api/restaurant/") ||
    moduleName === "@repo/mock/restaurant" ||
    moduleName.startsWith("@repo/mock/restaurant/") ||
    moduleName.startsWith("@repo/types/restaurant-contract/")
  ) {
    return context.resolveRequest(context, require.resolve(moduleName), platform);
  }
  if (moduleName === "@repo/lib/zod") {
    return { type: "sourceFile", filePath: require.resolve("@repo/lib/zod") };
  }
  return defaultResolveRequest
    ? defaultResolveRequest(context, moduleName, platform)
    : context.resolveRequest(context, moduleName, platform);
};

// 1rem = 16px like the browser (NativeWind defaults to 14 on native, which shrinks every size by 12.5%)
module.exports = withNativeWind(config, { input: "./global.css", inlineRem: 16 });
