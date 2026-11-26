import * as Location from "expo-location";
import * as TaskManager from "expo-task-manager";
import { DRIVER_LOCATION_CONFIG } from "@repo/config";
import { useDriverStore } from "@repo/store";
import { keepPosition } from "../driverPosition";

const { TASK_NAME } = DRIVER_LOCATION_CONFIG;

/** The phone tells the position here while the app is not on screen. Who follows it sends it on to the server. */
async function onPositions({
  data,
  error,
}: TaskManager.TaskManagerTaskBody<{ locations?: Location.LocationObject[] }>) {
  if (!useDriverStore.getState().isOnline) {
    // Left over from a time online
    await Location.stopLocationUpdatesAsync(TASK_NAME).catch(() => {});
    return;
  }
  const latest = data?.locations?.at(-1);
  if (!error && latest) keepPosition(latest);
}

// At module scope: the phone may start the app only for this
if (!TaskManager.isTaskDefined(TASK_NAME)) TaskManager.defineTask(TASK_NAME, onPositions);
