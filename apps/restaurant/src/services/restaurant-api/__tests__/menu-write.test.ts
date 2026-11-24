import assert from "node:assert/strict";
import test from "node:test";
import {
  createMenuWriteGate,
  uncertainWrite,
} from "../../../features/menu/writeGate";
import { setupMenu } from "./menu.helpers";
import { RestaurantApiError } from "../errors";
test("a known offline rejection is not a potentially committed network write", async () => {
  const gate = createMenuWriteGate(
    () => true,
    () => false,
  );
  let writes = 0,
    reads = 0;
  await assert.rejects(
    gate(
      async () => {
        writes++;
      },
      async () => {
        reads++;
      },
    ),
    (error) => {
      assert.ok(error instanceof RestaurantApiError);
      assert.equal(error.code, "OFFLINE");
      assert.equal(uncertainWrite(error), false);
      return true;
    },
  );
  assert.equal(writes, 0);
  assert.equal(reads, 0);
  assert.equal(
    uncertainWrite(new RestaurantApiError("unknown", 0, "ERR_NETWORK")),
    true,
  );
  assert.equal(
    uncertainWrite(new RestaurantApiError("unknown", 0, "ETIMEDOUT")),
    true,
  );
});
test("menu gate rejects double taps until reconciliation finishes and never replays offline writes", async () => {
  let online = true;
  let writes = 0;
  let reads = 0;
  let release!: () => void;
  const gate = createMenuWriteGate(
    () => true,
    () => online,
  );
  const pending = gate(
    async () => {
      writes++;
      return 1;
    },
    async () => {
      reads++;
      await new Promise<void>((resolve) => {
        release = resolve;
      });
    },
  );
  await new Promise((resolve) => setImmediate(resolve));
  await assert.rejects(
    gate(
      async () => {
        writes++;
      },
      async () => {},
    ),
  );
  release();
  assert.equal(await pending, 1);
  assert.equal(writes, 1);
  assert.equal(reads, 1);
  online = false;
  await assert.rejects(
    gate(
      async () => {
        writes++;
      },
      async () => {},
    ),
  );
  online = true;
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(writes, 1);
});
test("menu gate drops late success and cache reconciliation after account switch", async () => {
  let current = true;
  let reads = 0;
  const gate = createMenuWriteGate(
    () => current,
    () => true,
  );
  await assert.rejects(
    gate(
      async () => {
        current = false;
        return 1;
      },
      async () => {
        reads++;
      },
    ),
    (error) => error instanceof Error && error.name === "CanceledError",
  );
  await assert.rejects(
    gate(
      async () => 2,
      async () => {
        reads++;
      },
    ),
  );
  assert.equal(reads, 0);
});
test("in-flight dish write cannot cross into the next account", async () => {
  const { api, server, session } = await setupMenu();
  server.enqueueFault({
    method: "PUT",
    path: "/api/v1/dishes",
    latencyMs: 100,
  });
  const old = api.menu.updateDish({
    id: 101,
    restaurantId: 1,
    availabilityQuantity: 0,
  });
  const rejected = assert.rejects(old);
  await session.login({
    username: "restaurant.b@example.test",
    password: "eatzy123",
  });
  await rejected;
  assert.equal((await api.menu.dish(201)).availabilityQuantity, 12);
  assert.equal(
    server.calls.some(
      (call) => call.path === "/api/v1/dishes" && call.method === "PUT",
    ),
    false,
  );
});
