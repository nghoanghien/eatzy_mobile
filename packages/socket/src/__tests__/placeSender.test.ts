import { test } from "node:test";
import assert from "node:assert/strict";
import { makePlaceSender } from "../placeSender";

const HERE = { latitude: 10.87, longitude: 106.79 };

function setup() {
  const state = { now: 1_000_000, isConnected: true, sent: [] as unknown[], woken: 0 };
  const send = makePlaceSender({
    publish: (body) => {
      if (state.isConnected) state.sent.push(body);
      return state.isConnected;
    },
    wake: () => state.woken++,
    now: () => state.now,
  });
  return { state, send };
}

test("the first position goes out at once, the next after a pause", () => {
  const { state, send } = setup();
  send(HERE);
  state.now += 1_000;
  send(HERE);
  assert.equal(state.sent.length, 1);
  assert.deepEqual(state.sent[0], { ...HERE, timestamp: new Date(1_000_000).toISOString() });
  state.now += 4_000;
  send(HERE);
  assert.equal(state.sent.length, 2);
});

test("without a connection it asks for one, and does not count as sent", () => {
  const { state, send } = setup();
  state.isConnected = false;
  send(HERE);
  assert.equal(state.woken, 1);
  state.isConnected = true;
  send(HERE);
  assert.equal(state.sent.length, 1);
});

test("nothing goes out before the phone knows where it is", () => {
  const { state, send } = setup();
  send(null);
  assert.equal(state.sent.length + state.woken, 0);
});
