const fs = require("fs");
const path = require("path");
const { withDangerousMod, withInfoPlist, withXcodeProject } = require("expo/config-plugins");

const TARGET = "EatzyLive";
const MODULE = path.join(__dirname, "../modules/live-order");
const SOURCES = [path.join(MODULE, "ios/EatzyLiveAttributes.swift"), path.join(MODULE, "widget/EatzyLiveWidget.swift")];
/** The first iOS that has what the widget uses. The app itself still runs on older ones. */
const MIN_IOS = "16.2";

const withKeys = (config) =>
  withInfoPlist(config, (mod) => {
    mod.modResults.NSSupportsLiveActivities = true;
    mod.modResults.UIBackgroundModes = [...new Set([...(mod.modResults.UIBackgroundModes ?? []), "audio", "location"])];
    return mod;
  });

const withFiles = (config) =>
  withDangerousMod(config, [
    "ios",
    (mod) => {
      const folder = path.join(mod.modRequest.platformProjectRoot, TARGET);
      fs.mkdirSync(folder, { recursive: true });
      for (const file of SOURCES) fs.copyFileSync(file, path.join(folder, path.basename(file)));
      fs.copyFileSync(path.join(MODULE, "widget/Info.plist"), path.join(folder, `${TARGET}-Info.plist`));
      return mod;
    },
  ]);

const withTarget = (config) =>
  withXcodeProject(config, (mod) => {
    const project = mod.modResults;
    if (project.pbxTargetByName(TARGET)) return mod;
    // Without these, `addTarget` leaves out that the app needs the widget
    project.hash.project.objects.PBXTargetDependency ??= {};
    project.hash.project.objects.PBXContainerItemProxy ??= {};

    const names = SOURCES.map((file) => path.basename(file));
    const target = project.addTarget(TARGET, "app_extension", TARGET, `${mod.ios.bundleIdentifier}.live`);
    project.addBuildPhase(names, "PBXSourcesBuildPhase", "Sources", target.uuid, undefined, `"${TARGET}"`);
    project.addBuildPhase([], "PBXFrameworksBuildPhase", "Frameworks", target.uuid);
    project.addBuildPhase([], "PBXResourcesBuildPhase", "Resources", target.uuid);
    const group = project.addPbxGroup([...names, `${TARGET}-Info.plist`], TARGET, TARGET);
    project.addToPbxGroup(group.uuid, project.getFirstProject().firstProject.mainGroup);

    const list = project.pbxXCConfigurationList()[target.pbxNativeTarget.buildConfigurationList];
    for (const { value } of list.buildConfigurations)
      Object.assign(project.pbxXCBuildConfigurationSection()[value].buildSettings, {
        CODE_SIGN_STYLE: "Automatic",
        CURRENT_PROJECT_VERSION: "1",
        IPHONEOS_DEPLOYMENT_TARGET: MIN_IOS,
        MARKETING_VERSION: mod.version ?? "1.0.0",
        SWIFT_VERSION: "5.0",
        TARGETED_DEVICE_FAMILY: `"1,2"`,
      });
    return mod;
  });

/** Adds the widget that draws the live card to the iOS project, and lets the app go on in the background. */
module.exports = (config) => withTarget(withFiles(withKeys(config)));
