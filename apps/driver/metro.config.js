const { getDefaultConfig } = require("expo/metro-config");
const { withNativeWind } = require("nativewind/metro");
const path = require("path");

const projectRoot = __dirname;
const monorepoRoot = path.resolve(projectRoot, "../..");

process.env.EXPO_ROUTER_APP_ROOT = path.resolve(projectRoot, "app");

const config = getDefaultConfig(projectRoot);

// Transformed files hold the page folder of their app (EXPO_ROUTER_APP_ROOT), so the apps must not share them
config.cacheVersion = "driver";

config.watchFolders = [monorepoRoot];
config.resolver.nodeModulesPaths = [
  path.resolve(projectRoot, "node_modules"),
  path.resolve(monorepoRoot, "node_modules"),
];

// Prevent Metro from bundling duplicate nested copies of react / react-native
// (e.g. node_modules/expo-router/node_modules/react-native) which causes
// InitializeCore to execute twice under Hermes Bridgeless mode.
const existingBlockList = config.resolver.blockList
  ? Array.isArray(config.resolver.blockList)
    ? config.resolver.blockList
    : [config.resolver.blockList]
  : [];
config.resolver.blockList = [
  ...existingBlockList,
  /node_modules[\\/].+[\\/]node_modules[\\/]react-native[\\/].*/,
  /node_modules[\\/].+[\\/]node_modules[\\/]react[\\/].*/,
];

// Resolve the `@/*` -> `src/*` alias (mirrors tsconfig `paths`) so Metro and tsc agree.
const defaultResolveRequest = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (moduleName.startsWith("@/")) {
    const target = path.resolve(projectRoot, "src", moduleName.slice(2));
    return (defaultResolveRequest ?? context.resolveRequest)(context, target, platform);
  }
  return (defaultResolveRequest ?? context.resolveRequest)(context, moduleName, platform);
};

// 1rem = 16px like the browser (NativeWind defaults to 14 on native, which shrinks every size by 12.5%)
module.exports = withNativeWind(config, { input: "./global.css", inlineRem: 16 });
