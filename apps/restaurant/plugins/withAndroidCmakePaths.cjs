const { withAppBuildGradle } = require("expo/config-plugins");
const { mergeContents } = require("@expo/config-plugins/build/utils/generateCode");

const block = `    externalNativeBuild {
        cmake {
            // Reads long paths on Windows; without it the version of React Native is used
            if (new File(android.sdkDirectory, "cmake/3.31.6").exists()) {
                version "3.31.6"
            }
        }
    }`;

function configureGradle(contents) {
  const anchor = /defaultConfig\s*\{/;
  if (!anchor.test(contents)) {
    throw new Error("Restaurant CMake configuration requires Android defaultConfig");
  }
  return mergeContents({
    src: contents,
    newSrc: block,
    tag: "restaurant-windows-cmake",
    anchor,
    offset: 0,
    comment: "//",
  }).contents;
}

module.exports = function withAndroidCmakePaths(config) {
  return withAppBuildGradle(config, (mod) => {
    if (mod.modResults.language !== "groovy") {
      throw new Error("Restaurant CMake configuration requires a Groovy build.gradle");
    }
    mod.modResults.contents = configureGradle(mod.modResults.contents);
    return mod;
  });
};

module.exports.configureGradle = configureGradle;
