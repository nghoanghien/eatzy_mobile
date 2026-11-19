# Restaurant native runtime

Restaurant uses Expo SDK 52, React Native 0.76.7 and the New Architecture. A development Android APK runs the native modules; Metro supplies JavaScript during development. Expo Go does not include this app's MMKV/Nitro modules.

## Dependencies and reproducible installation

`react-native-mmkv` 4.0.1 and `react-native-nitro-modules` 0.29.6 are pinned together in Restaurant and `@repo/store`. Keep the JavaScript packages and installed native binary in sync. Dependency changes require rebuilding the Android APK; restarting Metro alone does not update native modules.

The workspace applies a pnpm patch to bottom-sheet 5.2.14. It renames the captured `window` binding in the layout worklet and removes the Dimensions listener on unmount, across the source, ESM and CommonJS entries. This addresses the [upstream Dimensions/worklet issue](https://github.com/gorhom/react-native-bottom-sheet/issues/2734). The patch is stored in `apps/restaurant/patches` and registered in `pnpm-workspace.yaml` and the lockfile. Do not edit the installed package manually.

```sh
pnpm install --frozen-lockfile
pnpm --filter restaurant android
```

The Android command uses Metro port 8083. To run Metro separately after a compatible APK is installed:

```sh
pnpm --filter restaurant dev
adb reverse tcp:8083 tcp:8083
```

The emulator/device's debug bundle location must use the same port. Android build tooling, a compatible JDK and an Android SDK are required. Generated native projects and build outputs are ignored; durable configuration belongs in the Expo app config and managed plugins/patches.

The app-local `index.js` imports Expo Router. Metro keeps the app as its server root with `EXPO_NO_METRO_WORKSPACE_ROOT`; workspace packages remain available through `watchFolders`. The local entry keeps development/HMR and SDK 52's native bundle export from resolving a hoisted entry against different roots.

The app-local `withAndroidCmakePaths` Expo plugin selects Android SDK CMake 3.31.6 for the app on Windows. It includes Ninja 1.12.1, which supports long paths; CMake 3.22.1 includes Ninja 1.10.2. Windows long-path support must also be enabled. Install the SDK package with `sdkmanager "cmake;3.31.6"`. Other operating systems keep the default toolchain. See [Expo's Windows path guidance](https://docs.expo.dev/troubleshooting/windows-long-paths/). SDK 52 uses the app-local plugin to configure Gradle directly; the newer Expo `android.cmakeVersion` property is not assumed available. Generated Gradle files are recreated by prebuild.

The managed CSS interop patch bounds warning-prop serialization by depth, node count, keys and string length, and reads property descriptors without invoking getters. This prevents diagnostic formatting from traversing React owner graphs indefinitely. Warnings remain enabled. Shared primary buttons use a native shadow style so switching variants does not introduce a CSS variable provider.

## Device settings and lifecycle

Sound enabled/volume, haptics and keep-awake preferences use the existing shared settings store. MMKV is loaded with a literal require so Metro can bundle it. Development may fall back to RAM when native modules are unavailable; that fallback does not provide persistence. Release storage initialization fails if native storage cannot initialize.

Sound and haptic previews respect the current preferences. Leaving the app releases one-shot audio previews. Keep-awake requires an authenticated Restaurant session, an open store, the preference enabled and the app in the foreground; asynchronous activation/cleanup is serialized to avoid stale locks.

Expo development tooling acquires its own keep-awake tag. Check the application's keep-awake window flag in a release build, where that development lock is absent.

Android uses `softwareKeyboardLayoutMode: resize`. Auth inputs allow their height to grow with font scaling; the auth drawer uses the shared `KeyboardAwareScreen` to scroll focused fields above the keyboard. Restaurant input sheets use `SheetTextInput`, `adjustPan` and keyboard-blur restoration so the bottom sheet can account for keyboard height with the translucent root window. `KeyboardSheetBody` uses the shared keyboard inset to cap the body height, keeping the scrollable fields and action footer in the visible area.

Development exposes `__EATZY_RESTAURANT_DEVICE__()` with native-storage flags, window dimensions and the four device preferences. It does not expose credentials or account/query storage contents. `__EATZY_RESTAURANT_AUDIO__()` reports native player volume/playback state for development inspection. These helpers are unavailable in release builds.

An emulator cannot establish physical vibration, audible output, battery use or iOS behavior. Native storage persistence needs a process-restart check; a Node storage test alone does not establish it.
