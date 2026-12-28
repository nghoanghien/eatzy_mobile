import assert from "node:assert/strict";
import Module from "node:module";
import test, { beforeEach } from "node:test";

/** The part of the phone that follows the driver. Starting takes a moment, as it does there. */
const phone = { isRunning: false, starts: 0, stops: 0 };
const moment = () => new Promise((done) => setTimeout(done, 5));
const granted = async () => ({ granted: true, canAskAgain: true });
const location = {
  ActivityType: { AutomotiveNavigation: 2 },
  getForegroundPermissionsAsync: granted,
  getBackgroundPermissionsAsync: granted,
  hasStartedLocationUpdatesAsync: async () => phone.isRunning,
  startLocationUpdatesAsync: async () => {
    await moment();
    phone.isRunning = true;
    phone.starts++;
  },
  stopLocationUpdatesAsync: async () => {
    await moment();
    phone.isRunning = false;
    phone.stops++;
  },
};

type Load = (request: string, ...rest: unknown[]) => unknown;
const loader = Module as unknown as { _load: Load };
const load = loader._load;
loader._load = function (this: unknown, request, ...rest) {
  return request === "expo-location" ? location : load.call(this, request, ...rest);
};
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { DriverLocationService } = require("../services/DriverLocationService") as {
  DriverLocationService: typeof import("../services/DriverLocationService").DriverLocationService;
};

beforeEach(async () => {
  await DriverLocationService.stop();
  Object.assign(phone, { isRunning: false, starts: 0, stops: 0 });
});

test("a stop ends what is running", async () => {
  assert.equal(await DriverLocationService.setMode("online_idle"), true);
  assert.equal(phone.isRunning, true);
  await DriverLocationService.stop();
  assert.equal(phone.isRunning, false);
});

test("signed out while it is still starting: nothing is left running", async () => {
  const start = DriverLocationService.setMode("online_idle");
  await DriverLocationService.stop();
  await start;
  await moment();
  assert.equal(phone.starts, 1);
  assert.equal(phone.isRunning, false);
});

test("an order changes the mode once, and the same mode changes nothing", async () => {
  await DriverLocationService.setMode("online_idle");
  await Promise.all([DriverLocationService.setMode("on_delivery"), DriverLocationService.setMode("on_delivery")]);
  assert.equal(phone.starts, 2);
  assert.equal(phone.isRunning, true);
});
