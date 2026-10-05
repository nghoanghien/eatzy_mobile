import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  createStorage,
  zustandStorage,
  clearStorage,
  clearAllStorage,
  EATZY_STORE_ID,
  EATZY_QUERY_ID,
  appStoreStorage,
  queryClientStorage,
} from "../storage";
import { useAuthStore } from "../auth";
import { useCartStore } from "../cart";

describe("Eatzy Storage & MMKV Architecture", () => {
  it("should separate app store storage and query cache storage", () => {
    assert.strictEqual(appStoreStorage.id, EATZY_STORE_ID);
    assert.strictEqual(queryClientStorage.id, EATZY_QUERY_ID);

    // Write to app store
    appStoreStorage.set("test_key", "store_val");
    assert.strictEqual(appStoreStorage.getString("test_key"), "store_val");

    // Query storage should remain clean and isolated
    assert.strictEqual(queryClientStorage.getString("test_key"), undefined);

    // Clean up
    clearStorage(EATZY_STORE_ID);
    assert.strictEqual(appStoreStorage.getString("test_key"), undefined);
  });

  it("should support zustandStorage StateStorage contract", () => {
    zustandStorage.setItem("session_key", JSON.stringify({ active: true }));
    const raw = zustandStorage.getItem("session_key");
    assert.ok(raw);
    const parsed = JSON.parse(raw as string);
    assert.strictEqual(parsed.active, true);

    zustandStorage.removeItem("session_key");
    assert.strictEqual(zustandStorage.getItem("session_key"), null);
  });

  it("should enforce security: never persist raw access token in useAuthStore", () => {
    useAuthStore.getState().setLogin("sensitive_raw_access_token_xyz", {
      id: 123,
      email: "chef@eatzy.vn",
      name: "Chef Huy",
      role: { id: 1, name: "ROLE_RESTAURANT" },
      phone: "0901234567",
    });

    // In-memory state has both token and user
    const state = useAuthStore.getState();
    assert.strictEqual(state.token, "sensitive_raw_access_token_xyz");
    assert.strictEqual(state.isAuthenticated, true);
    assert.strictEqual(state.user?.email, "chef@eatzy.vn");

    // Check what was serialized to zustandStorage (MMKV)
    const storedRaw = zustandStorage.getItem("eatzy-auth-storage");
    assert.ok(storedRaw);
    const storedJson = JSON.parse(storedRaw as string);

    // SECURITY CHECK: partialize must ensure token is NOT in stored state
    assert.strictEqual(storedJson.state.token, undefined);
    assert.strictEqual(storedJson.state.user.id, 123);
    assert.strictEqual(storedJson.state.user.email, "chef@eatzy.vn");

    // Clean up
    useAuthStore.getState().logout();
  });

  it("should persist cart state properly in useCartStore", () => {
    useCartStore.getState().addItem({
      id: "dish_1",
      name: "Phở Bò Tái Lăn",
      price: 65000,
      restaurantId: "rest_1",
      quantity: 2,
    });

    const total = useCartStore.getState().total();
    assert.strictEqual(total, 130000);

    const storedRaw = zustandStorage.getItem("eatzy-cart");
    assert.ok(storedRaw);
    const storedJson = JSON.parse(storedRaw as string);
    assert.strictEqual(storedJson.state.items.length, 1);
    assert.strictEqual(storedJson.state.items[0].name, "Phở Bò Tái Lăn");

    // Clean up
    useCartStore.getState().clearCart();
  });

  it("should clear all storages on clearAllStorage()", () => {
    appStoreStorage.set("k1", "v1");
    queryClientStorage.set("k2", "v2");

    clearAllStorage();

    assert.strictEqual(appStoreStorage.getString("k1"), undefined);
    assert.strictEqual(queryClientStorage.getString("k2"), undefined);
  });
});
