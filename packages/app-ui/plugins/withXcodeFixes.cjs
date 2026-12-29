const { withInfoPlist, withPodfile } = require("expo/config-plugins");

const START = "    # Eatzy: libraries of React Native 0.76 with a newer Xcode";
const END = "    # Eatzy: end";

const FIXES = `${START}
    installer.pods_project.targets.each do |target|
      target.build_configurations.each do |config|
        # Xcode 27 builds for iOS 15 and later only
        if Gem::Version.new(config.build_settings['IPHONEOS_DEPLOYMENT_TARGET'] || '9.0') < Gem::Version.new('15.1')
          config.build_settings['IPHONEOS_DEPLOYMENT_TARGET'] = '15.1'
        end
      end
    end
    # The checks that fmt does while compiling are not valid C++ for newer versions of clang
    Dir.glob(File.join(installer.sandbox.root, 'fmt/include/fmt/{core,base}.h')).each do |header|
      source = File.read(header)
      fixed = source.sub("#ifndef FMT_CONSTEVAL\\n", "#ifndef FMT_CONSTEVAL\\n#  define FMT_CONSTEVAL\\n#endif\\n#ifndef FMT_CONSTEVAL\\n")
      next if fixed == source || source.include?("#  define FMT_CONSTEVAL\\n#endif\\n#ifndef FMT_CONSTEVAL")
      File.chmod(0644, header)
      File.write(header, fixed)
    end
${END}
`;

/** See `modules/ios-scene`. */
const withScene = (config) =>
  withInfoPlist(config, (mod) => {
    mod.modResults.UIApplicationSceneManifest = {
      UIApplicationSupportsMultipleScenes: false,
      UISceneConfigurations: {
        UIWindowSceneSessionRoleApplication: [
          { UISceneConfigurationName: "Default Configuration", UISceneDelegateClassName: "EatzySceneDelegate" },
        ],
      },
    };
    return mod;
  });

const withLibraries = (config) =>
  withPodfile(config, (mod) => {
    const { contents } = mod.modResults;
    if (contents.includes(START)) return mod;
    // After React Native has set its own values
    const anchor = /(react_native_post_install\([\s\S]*?\n    \)\n)/;
    if (!anchor.test(contents)) throw new Error("withXcodeFixes: react_native_post_install is not in the Podfile");
    mod.modResults.contents = contents.replace(anchor, (found) => `${found}\n${FIXES}`);
    return mod;
  });

/** `EATZY_IOS_ID=com.somebody.eatzy`: ids that the Apple account of whoever builds can have. See scripts/build-ios.mjs. */
const withOwnId = (config) => {
  const prefix = process.env.EATZY_IOS_ID;
  if (prefix) config.ios.bundleIdentifier = config.ios.bundleIdentifier.replace("com.eatzy", prefix);
  return config;
};

/** Lets the app build with the Xcode of today and start on iOS 27. `ios` is generated, so it cannot be done there by hand. */
module.exports = (config) => withLibraries(withScene(withOwnId(config)));
