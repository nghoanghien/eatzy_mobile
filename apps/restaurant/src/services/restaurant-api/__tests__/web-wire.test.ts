import assert from "node:assert/strict";
import test from "node:test";
import type {
  BackendDishDTO,
  BackendRestaurantMenuDTO,
  BackendRestaurantDetailDTO,
  ResRestaurantDTO,
} from "@repo/types/restaurant-contract/web-wire";
import { decodeDish, decodeMenuTree, dishWriteToWire } from "../menu";
import {
  decodeRestaurant,
  decodeRestaurantMutation,
  decodeOrder,
} from "../decoders";
import { decodeFullReport, decodeMenuReport } from "../reports";
import { reportFull, reportMenu } from "../../../mocks/reports";
import { createFixtures } from "../../../mocks/fixtures";
import { setupMenu, status } from "./menu.helpers";

test("dish and owner-menu responses decode their distinct web DTOs", () => {
  const dish: BackendDishDTO = {
    id: 1,
    name: "Dish",
    description: "",
    price: 0,
    imageUrl: "",
    availabilityQuantity: 0,
    menuOptionGroups: [
      {
        id: 2,
        title: "Size",
        required: true,
        minSelect: 1,
        maxSelect: 1,
        options: [{ id: 3, name: "Small", price: 0 }],
      },
    ],
  };
  const menu: BackendRestaurantMenuDTO = {
    id: 1,
    name: "Owner",
    dishes: [
      {
        id: 4,
        name: "Category",
        dishes: [
          {
            ...dish,
            menuOptionGroupCount: 1,
            menuOptionGroups: [
              {
                id: 2,
                name: "Size",
                minChoices: 1,
                maxChoices: 1,
                menuOptions: [
                  {
                    id: 3,
                    name: "Small",
                    priceAdjustment: 0,
                    isAvailable: false,
                  },
                ],
              },
            ],
          },
        ],
      },
    ],
  };
  assert.equal(decodeDish(dish).menuOptionGroups?.[0]?.name, "Size");
  assert.equal(
    decodeMenuTree(menu).dishes[0]?.dishes[0]?.menuOptionGroups?.[0]
      ?.menuOptions[0]?.available,
    false,
  );
  assert.throws(() => decodeDish(menu.dishes[0]!.dishes[0]));
  assert.throws(() =>
    decodeMenuTree({
      ...menu,
      dishes: [{ id: 4, name: "Category", dishes: [dish] }],
    }),
  );
});

test("dish writes serialize web names and relation IDs, keeping editor names internal", () => {
  const body = dishWriteToWire({
    name: "Dish",
    description: "",
    price: 0,
    imageUrl: "",
    availabilityQuantity: 0,
    restaurant: { id: 1 },
    category: { id: 2 },
    menuOptionGroups: [
      {
        id: null,
        groupName: "Size",
        menuOptions: [{ id: null, name: "Small", priceAdjustment: 0 }],
      },
    ],
  });
  assert.deepEqual(body, {
    name: "Dish",
    description: "",
    price: 0,
    imageUrl: "",
    availabilityQuantity: 0,
    restaurant: { id: 1 },
    restaurantId: 1,
    category: { id: 2 },
    categoryId: 2,
    menuOptionGroups: [
      {
        id: null,
        name: "Size",
        minChoices: 0,
        maxChoices: 0,
        menuOptions: [
          { id: null, name: "Small", priceAdjustment: 0, isAvailable: true },
        ],
      },
    ],
  });
});

test("restaurant detail keeps raw star counts while open/close permits omitted status", () => {
  const detail: BackendRestaurantDetailDTO = {
    id: 1,
    name: "Owner",
    slug: "owner",
    address: "Address",
    status: "OPEN",
    oneStarCount: 0,
    twoStarCount: 1,
    threeStarCount: 2,
    fourStarCount: 3,
    fiveStarCount: 4,
    distance: 0,
    restaurantTypes: { id: 1, name: "Food" },
  };
  assert.deepEqual(decodeRestaurant(detail), detail);
  const mutation: ResRestaurantDTO = {
    id: 1,
    name: "Owner",
    slug: "owner",
    address: "Address",
  };
  assert.deepEqual(decodeRestaurantMutation(mutation), mutation);
  assert.throws(() => decodeRestaurant(mutation));
  assert.throws(() => decodeRestaurant({ ...detail, latitude: null }));
});

test("web numeric report fields and optional order settlement reject null", () => {
  const fixtures = createFixtures();
  assert.throws(() =>
    decodeFullReport({ ...reportFull(fixtures.orders, []), netRevenue: null }),
  );
  const menu = reportMenu(fixtures.orders, []);
  assert.throws(() =>
    decodeMenuReport({
      ...menu,
      topSellingDishes: [{ ...menu.topSellingDishes[0], trendPercent: null }],
    }),
  );
  assert.throws(() =>
    decodeOrder({ ...fixtures.orders[0], restaurantNetEarning: null }),
  );
  const { restaurantNetEarning: omitted, ...withoutSettlement } =
    fixtures.orders[0]!;
  assert.equal(decodeOrder(withoutSettlement).restaurantNetEarning, undefined);
});

test("unverified inbox is disabled and invented target-id/search query routes fail", async () => {
  const { api, session } = await setupMenu();
  assert.equal(api.capabilities.inbox, false);
  assert.equal(api.capabilities.ownerReviewPaging, false);
  await assert.rejects(
    session.request({
      method: "GET",
      path: "/api/v1/reviews/target-id/1",
      decode: (value) => value,
    }),
    status(404),
  );
  await assert.rejects(
    session.request({
      method: "GET",
      path: "/api/v1/wallet-transactions/my-transactions",
      query: { search: "Dish" },
      decode: (value) => value,
    }),
    status(400),
  );
});
