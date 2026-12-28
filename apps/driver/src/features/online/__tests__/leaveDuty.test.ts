import assert from "node:assert/strict";
import test from "node:test";
import { leaveDuty } from "../leaveDuty";

test("only a driver who is online goes offline", async () => {
  let calls = 0;
  const goOffline = async () => void calls++;
  await leaveDuty(false, goOffline);
  assert.equal(calls, 0);
  await leaveDuty(true, goOffline);
  assert.equal(calls, 1);
});

test("signing out goes on when the server refuses or does not answer", async () => {
  await leaveDuty(true, () => Promise.reject(new Error("Driver has an active order reservation")));
  await leaveDuty(true, () => new Promise(() => {}), 10);
});
