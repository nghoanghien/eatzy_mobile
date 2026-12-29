import { PermissionsAndroid, Platform } from "react-native";
import { nativeLiveOrder } from "../../modules/live-order";

export async function askPermission() {
  if (Platform.OS === "android" && Number(Platform.Version) >= 33)
    await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS!);
  await nativeLiveOrder?.askPermission?.();
}
