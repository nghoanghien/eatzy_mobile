import assert from "node:assert/strict";
import test from "node:test";
import type { HttpRequest } from "@repo/types/restaurant-contract/contracts";
import { createMockTransport } from "../../../mocks/transport";
import { createRestaurantApi } from "../api";
import { RestaurantSession } from "../session";
import { setupMenu } from "./menu.helpers";

test("a photo goes as a form to /files, and has long enough on a slow connection", async () => {
  const { server } = await setupMenu();
  const mock = createMockTransport(server);
  const sent: HttpRequest[] = [];
  const session = new RestaurantSession({
    send: (request) => {
      sent.push(request);
      return mock.send(request);
    },
  });
  await session.login({ username: "restaurant.a@example.test", password: "eatzy123" });
  const photo = { uri: "file:///cover.jpg", name: "cover.jpg", type: "image/jpeg" };
  const address = await createRestaurantApi(session).files.upload(photo, "restaurants");
  assert.equal(typeof address, "string");
  const request = sent.at(-1);
  assert.equal(request?.path, "/api/v1/files");
  assert.equal(request?.isForm, true);
  assert.deepEqual(request?.body, { file: photo, folder: "restaurants" });
  assert.ok((request?.timeoutMs ?? 0) >= 60_000);
});
