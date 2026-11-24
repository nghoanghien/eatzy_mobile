import assert from "node:assert/strict";
import test from "node:test";
import {
  RestaurantEvents,
  type ConnectionState,
  type Destination,
} from "../../restaurant-sync/events";
import {
  RestaurantSyncCoordinator,
  type Scheduler,
} from "../../restaurant-sync/coordinator";
import {
  arrivalBaseline,
  pendingArrivals,
} from "../../restaurant-sync/arrivals";
import { RestaurantMockServer } from "../../../mocks/server";
import { createFixtures } from "../../../mocks/fixtures";
import { createMockTransport } from "../../../mocks/transport";
import { RestaurantSession } from "../session";
import { createRestaurantApi } from "../api";

const A = { username: "restaurant.a@example.test", password: "eatzy123" };
const B = { ...A, username: "restaurant.b@example.test" };
const tick = () => new Promise<void>((resolve) => setImmediate(resolve));
async function setup() {
  const server = new RestaurantMockServer();
  const session = new RestaurantSession(createMockTransport(server));
  const events = new RestaurantEvents(server.connectEvents);
  session.observeCredentials(events.setCredentials);
  await session.login(A);
  return { server, session, events, api: createRestaurantApi(session) };
}
class Clock implements Scheduler {
  tasks = new Map<number, { callback: () => void; ms: number }>();
  private sequence = 0;
  set(callback: () => void, ms: number) {
    const id = ++this.sequence;
    this.tasks.set(id, { callback, ms });
    return id;
  }
  clear(handle: unknown) {
    this.tasks.delete(handle as number);
  }
  get nextMs() {
    return [...this.tasks.values()][0]?.ms;
  }
  fire() {
    const entry = this.tasks.entries().next().value;
    assert.ok(entry);
    this.tasks.delete(entry[0]);
    entry[1].callback();
  }
}

test("subscriptions are independent, even for the same callback, and queues remain owner scoped", async () => {
  const { server, events } = await setup();
  let count = 0;
  const listener = () => count++;
  const first = events.subscribe("/user/queue/orders", listener);
  const second = events.subscribe("/user/queue/orders", listener);
  server.newOrder(1);
  assert.equal(count, 2);
  first();
  server.newOrder(1);
  assert.equal(count, 3);
  server.newOrder(2);
  assert.equal(count, 3);
  server.notify(101, {
    type: "SYSTEM",
    message: "System",
    destination: "/user/queue/system",
  });
  assert.equal(count, 3);
  second();
  server.newOrder(1);
  assert.equal(count, 3);
});

test("refresh token rotation reconnects listeners, logout disconnects and account switch cannot receive A events", async () => {
  const { server, session, events, api } = await setup();
  let received = 0;
  events.subscribe("/user/queue/orders", () => received++);
  server.expireAccess(101);
  await api.restaurant.getMine();
  assert.equal(events.getSnapshot(), "connected");
  server.newOrder(1);
  assert.equal(received, 1);
  await session.login(B);
  server.newOrder(1);
  assert.equal(received, 1);
  server.newOrder(2);
  assert.equal(received, 2);
  await session.logout();
  assert.equal(events.getSnapshot(), "idle");
  server.newOrder(2);
  assert.equal(received, 2);
});

test("late callbacks from a replaced transport generation are ignored", () => {
  const callbacks: {
    event: (destination: Destination, payload: unknown) => void;
    state: (state: ConnectionState) => void;
  }[] = [];
  let stopped = 0;
  let received = 0;
  const events = new RestaurantEvents((_token, event, state) => {
    callbacks.push({ event, state });
    state("connected");
    return () => {
      stopped++;
    };
  });
  events.subscribe("/user/queue/orders", () => received++);
  events.setCredentials("mock-A");
  events.setCredentials("mock-B");
  callbacks[0]!.event("/user/queue/orders", {});
  callbacks[0]!.state("disconnected");
  assert.equal(events.getSnapshot(), "connected");
  assert.equal(received, 0);
  callbacks[1]!.event("/user/queue/orders", {});
  assert.equal(received, 1);
  assert.equal(stopped, 1);
  events.setActive(false);
  callbacks[1]!.event("/user/queue/orders", {});
  assert.equal(received, 1);
});

test("connected 30s/fallback 5s schedule stops in background/offline and reconciles on resume", async () => {
  const { server, events } = await setup();
  const clock = new Clock();
  let reads = 0;
  let silenced = 0;
  const sync = new RestaurantSyncCoordinator(
    events,
    async () => {
      reads++;
    },
    () => {
      silenced++;
    },
    clock,
  );
  sync.start();
  await tick();
  assert.equal(reads, 1);
  assert.equal(clock.nextMs, 30000);
  const timerBefore = [...clock.tasks.keys()][0];
  sync.setEnvironment(true, true);
  sync.setEnvironment(true, true);
  assert.equal([...clock.tasks.keys()][0], timerBefore);
  server.setEventOnline(false);
  await tick();
  assert.equal(clock.nextMs, 5000);
  const before = reads;
  clock.fire();
  await tick();
  assert.equal(reads, before + 1);
  sync.setEnvironment(false, true);
  assert.equal(clock.tasks.size, 0);
  assert.ok(silenced);
  const background = reads;
  server.newOrder(1);
  await tick();
  assert.equal(reads, background);
  sync.setEnvironment(true, true);
  await tick();
  assert.ok(reads > background);
  assert.equal(clock.nextMs, 5000);
  server.setEventOnline(true);
  await tick();
  assert.equal(clock.nextMs, 30000);
  sync.setEnvironment(true, false);
  assert.equal(clock.tasks.size, 0);
  sync.setEnvironment(true, true);
  await tick();
  assert.equal(clock.nextMs, 30000);
  sync.stop();
  assert.equal(clock.tasks.size, 0);
});

test("READY-to-READY driver acceptance is read from HTTP, duplicate events never create inbox rows", async () => {
  const { server, api, events } = await setup();
  const states: string[] = [];
  const sync = new RestaurantSyncCoordinator(
    events,
    async () => {
      const order = await api.orders.detail(1003);
      states.push(
        `${order.orderStatus}:${order.assignedAt ? "pending" : order.driver ? "accepted" : "finding"}`,
      );
    },
    () => {},
    new Clock(),
  );
  sync.start();
  await tick();
  server.driverScenario(1003, "offer");
  await tick();
  server.driverScenario(1003, "accept");
  await tick();
  assert.ok(states.includes("READY:pending"));
  assert.ok(states.includes("READY:accepted"));
  const count = (await api.notifications.list(undefined, 100)).items.length;
  for (let index = 0; index < 5; index++) server.repeatLastEvent(101);
  await tick();
  assert.equal(
    (await api.notifications.list(undefined, 100)).items.length,
    count,
  );
  // The event carries a misleading status; HTTP remains authoritative.
  server.notify(101, {
    type: "ORDER_STATUS_CHANGED",
    message: "Signal",
    destination: "/user/queue/orders",
    orderId: 1003,
    orderStatus: "DELIVERED",
  });
  await tick();
  assert.equal(states[states.length - 1], "READY:accepted");
  sync.stop();
});

test("events during an in-flight read get a trailing read, and stop discards queued callbacks", async () => {
  const { server, events } = await setup();
  let release!: () => void;
  let reads = 0;
  const pending = new Promise<void>((resolve) => {
    release = resolve;
  });
  const sync = new RestaurantSyncCoordinator(
    events,
    async () => {
      reads++;
      if (reads === 1) await pending;
    },
    () => {},
    new Clock(),
  );
  sync.start();
  await tick();
  assert.equal(reads, 1);
  server.newOrder(1);
  server.repeatLastEvent(101);
  release();
  await tick();
  assert.equal(reads, 2);
  server.newOrder(1);
  sync.stop();
  await tick();
  assert.equal(reads, 2);
});

test("reconnect only schedules reads and a failed read cannot spin or enqueue mutations", async () => {
  const { server, events } = await setup();
  const clock = new Clock();
  let reads = 0;
  const sync = new RestaurantSyncCoordinator(
    events,
    async () => {
      reads++;
      throw new Error("Offline HTTP");
    },
    () => {},
    clock,
  );
  sync.start();
  await tick();
  assert.equal(reads, 1);
  await tick();
  assert.equal(reads, 1);
  server.setEventOnline(false);
  await tick();
  server.setEventOnline(true);
  await tick();
  assert.equal(reads, 3);
  assert.equal(
    server.calls.filter(
      (call) => call.method !== "GET" && !call.path.endsWith("/login"),
    ).length,
    0,
  );
  sync.stop();
  const real = new RestaurantEvents();
  real.setCredentials("test-credential");
  assert.equal(real.getSnapshot(), "unavailable");
});

test("arrival classification excludes baseline, pagination, old timestamps, background and nonpending statuses", () => {
  const initial = createFixtures().orders;
  const baseline = arrivalBaseline(initial);
  assert.deepEqual(pendingArrivals(initial, baseline, true), []);
  const template = initial[0]!;
  const fresh = { ...template, id: 9001, createdAt: "2026-12-23T00:00:00Z" };
  const older = { ...fresh, id: 9002, createdAt: "2026-12-21T00:00:00Z" };
  assert.deepEqual(
    pendingArrivals([fresh, older, ...initial], baseline, true),
    [{ id: 9001, status: "pending" }],
  );
  assert.deepEqual(pendingArrivals([fresh], baseline, false), []);
  assert.deepEqual(
    pendingArrivals([{ ...fresh, orderStatus: "PREPARING" }], baseline, true),
    [],
  );
  assert.deepEqual(
    pendingArrivals(
      initial.map((order) => ({ ...order, orderStatus: "PENDING" })),
      baseline,
      true,
    ),
    [],
  );
});

test("a broken subscriber cannot prevent other listeners or turn a committed HTTP write into an error", async () => {
  const { events, server, api } = await setup();
  let delivered = 0;
  events.subscribe("/user/queue/orders", () => {
    throw new Error("UI subscriber failed");
  });
  events.subscribe("/user/queue/orders", () => {
    delivered++;
  });
  const id = server.newOrder(1);
  assert.equal(delivered, 1);
  assert.equal((await api.orders.accept(id)).orderStatus, "PREPARING");
  assert.equal(delivered, 2);
});

test("a connector failure becomes disconnected instead of breaking credential publication", () => {
  const events = new RestaurantEvents(() => {
    throw new Error("Handshake failed");
  });
  assert.doesNotThrow(() => events.setCredentials("test-credential"));
  assert.equal(events.getSnapshot(), "disconnected");
});
