import assert from "node:assert/strict";
import test from "node:test";
import { createRestaurantApi, forServer, RestaurantSession } from "@repo/api/restaurant";
import { createMockTransport, RestaurantMockServer } from "@repo/mock/restaurant";
import { applicationOf, formOf, issuesOf, packForm, readForm, type StoreForm } from "../../../features/register/form";

const email = "new.owner@example.test";
const password = "eatzy123";
const FORM: StoreForm = {
  name: "Quán Mới",
  contactPhone: "0901 234 567",
  description: "",
  typeId: 2,
  address: "12 Lê Lợi, Quận 1",
  latitude: 10.77,
  longitude: 106.7,
  avatarUrl: "https://pictures.example/logo.jpg",
  coverImageUrl: "",
};

test("from a new account to a store that takes orders, with a refusal in between", async () => {
  let now = Date.parse("2026-12-30T10:00:00Z");
  const server = new RestaurantMockServer(() => now);
  const api = createRestaurantApi(new RestaurantSession(createMockTransport(server, 0)));
  const login = () => api.auth.login({ username: email, password });
  await api.auth.register({ email, password });
  await assert.rejects(api.auth.register({ email, password }), /already exists/);
  await assert.rejects(login(), /not active yet/);
  await assert.rejects(api.auth.verifyEmail(email, "000000"));
  await api.auth.verifyEmail(email, "123456");
  await login();
  assert.equal(await api.application.mine(), null);
  assert.equal((await api.application.types()).length > 0, true);
  await assert.rejects(api.orders.list());

  await api.application.send(applicationOf(FORM));
  await assert.rejects(api.application.send(applicationOf(FORM)), /already has a restaurant/);
  const store = await api.application.mine();
  assert.equal(store?.status, "PENDING");
  assert.equal(store?.restaurantTypes?.id, 2);

  server.signUp.refuse(store!.id, "The logo is blurred");
  const refused = await api.application.mine();
  assert.equal(refused?.rejectionReason, "The logo is blurred");
  await api.application.sendAgain(applicationOf({ ...formOf(refused), description: "Phở bò" }));
  const again = await api.application.mine();
  assert.equal(again?.status, "PENDING");
  assert.equal(again?.rejectionReason, undefined);
  now += 21_000;
  assert.equal((await api.application.mine())?.status, "APPROVED");
  assert.equal((await api.orders.list()).meta.total, 0);
});

test("the server says that there is no store by an answer without data", async () => {
  const answers: Record<string, unknown> = {
    "/api/v1/auth/login": {
      access_token: "token",
      user: { id: 7, name: "An", email, role: { id: 3, name: "RESTAURANT" } },
    },
    "/api/v1/restaurants/my-restaurant": null,
  };
  const api = createRestaurantApi(
    new RestaurantSession(
      forServer({
        send: async ({ path }) => ({
          status: 200,
          headers: {},
          body: { statusCode: 200, error: null, message: "OK", data: answers[path] },
        }),
      }),
    ),
  );
  await api.auth.login({ username: email, password });
  assert.equal(await api.application.mine(), null);
});

test("the form says what is missing, and is kept without the photos of the phone", () => {
  assert.deepEqual(issuesOf(FORM), {});
  assert.deepEqual(Object.keys(issuesOf(formOf(null))).sort(), [
    "address",
    "avatarUrl",
    "contactPhone",
    "name",
    "typeId",
  ]);
  const saved = packForm(7, { ...FORM, avatarUrl: "file:///cache/logo.jpg" });
  assert.deepEqual(readForm(saved, 7), { ...FORM, avatarUrl: "" });
  assert.equal(readForm(saved, 8), null);
  for (const broken of ["", "{", "null", JSON.stringify({ userId: 7, form: { name: 3 } })])
    assert.equal(readForm(broken, 7), null);
});
