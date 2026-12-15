const path = require("path");
// Each app has its own `expo`, this package has none
const fromApp = (name) => require(require.resolve(name, { paths: [process.cwd(), path.resolve(__dirname, "../../..")] }));
const { withAndroidManifest, withInfoPlist, withMainActivity } = fromApp("expo/config-plugins");
const { mergeContents } = fromApp("@expo/config-plugins/build/utils/generateCode");

const TAG = "eatzy-tablet-rotation";
const BLOCK = `    // Phones stay upright, as the manifest says. A tablet lies on its side, whichever of the two it is
    if (resources.configuration.smallestScreenWidthDp >= 600) {
      requestedOrientation = android.content.pm.ActivityInfo.SCREEN_ORIENTATION_USER_LANDSCAPE
    }`;
const SIDEWAYS = ["LandscapeLeft", "LandscapeRight"];

/** `orientation: "portrait"` of app.json goes for phones; on tablets the apps are always sideways. */
module.exports = function withTabletRotation(config) {
  config = withMainActivity(config, (mod) => {
    if (mod.modResults.language !== "kt") throw new Error("withTabletRotation needs the Kotlin MainActivity");
    mod.modResults.contents = mergeContents({
      src: mod.modResults.contents,
      newSrc: BLOCK,
      tag: TAG,
      anchor: /super\.onCreate\(/,
      offset: 1,
      comment: "//",
    }).contents;
    return mod;
  });
  config = withAndroidManifest(config, (mod) => {
    const activity = mod.modResults.manifest.application?.[0]?.activity?.find(
      ({ $ }) => $["android:name"] === ".MainActivity",
    );
    if (!activity) throw new Error("withTabletRotation found no MainActivity");
    // Without it the app would start again when a tablet is folded or shares its screen
    const changes = new Set((activity.$["android:configChanges"] ?? "").split("|").filter(Boolean));
    changes.add("smallestScreenSize");
    activity.$["android:configChanges"] = [...changes].join("|");
    return mod;
  });
  return withInfoPlist(config, (mod) => {
    mod.modResults["UISupportedInterfaceOrientations~ipad"] = SIDEWAYS.map((way) => `UIInterfaceOrientation${way}`);
    // An iPad only keeps to these for an app that has the screen to itself
    mod.modResults.UIRequiresFullScreen = true;
    return mod;
  });
};
