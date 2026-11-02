import { Platform, NativeModules } from "react-native";

let MapboxInstance: any = null;

try {
  // Only attempt to require if not on web and native module exists in binary
  if (Platform.OS !== "web" && NativeModules && NativeModules.RNMBXModule) {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const mb = require("@rnmapbox/maps");
    MapboxInstance = mb?.default || mb;
  }
} catch {
  MapboxInstance = null;
}

export const Mapbox = MapboxInstance;
export const isMapboxNativeAvailable = (): boolean => Boolean(MapboxInstance);
export default Mapbox;
