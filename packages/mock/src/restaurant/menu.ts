import type { HttpRequest } from "@repo/types/restaurant-contract/contracts";
import type {
  CategoryDto,
  DishDto,
  MenuTreeDto,
} from "@repo/types/restaurant-contract/menu";
import { RestaurantApiError } from "@repo/types/restaurant-contract/errors";
import { isRecord } from "@repo/types/restaurant-contract/errors";
import {
  categorySchema,
  dishCreateSchema,
  dishUpdateSchema,
  dishWriteFromWire,
  type GroupWrite,
  type MenuGroupDto,
} from "@repo/types/restaurant-contract/menu";

import { fullMenu } from "./sample";

const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value));
export class MockMenu {
  /** Every store has more than the two dishes of the tests. */
  fill() {
    this.dishes = [1, 2].flatMap((owner) =>
      fullMenu(owner, this.categories, this.dishes),
    );
  }
  snapshot(owner: number): DishDto[] {
    return clone(this.dishes.filter((dish) => dish.restaurant?.id === owner));
  }
  private categories: CategoryDto[] = [1, 2].flatMap((id) => [
    { id: id * 10 + 1, name: "Món chính", restaurant: { id }, displayOrder: 0 },
    { id: id * 10 + 2, name: "Đồ uống", restaurant: { id }, displayOrder: 1 },
  ]);
  private dishes: DishDto[] = [1, 2].flatMap((id) => [
    {
      id: id * 100 + 1,
      name: "Cơm gà",
      description: "Cơm gà và rau theo mùa",
      price: 45000,
      imageUrl: "",
      availabilityQuantity: 12,
      restaurant: { id },
      category: { id: id * 10 + 1, name: "Món chính" },
      menuOptionGroups: [
        {
          id: id * 1000 + 1,
          name: "Thêm món",
          minChoices: 0,
          maxChoices: 1,
          menuOptions: [
            {
              id: id * 10000 + 1,
              name: "Không thêm",
              priceAdjustment: 0,
              available: true,
            },
            {
              id: id * 10000 + 2,
              name: "Trứng",
              priceAdjustment: 5000,
              available: false,
            },
          ],
        },
      ],
    },
    {
      id: id * 100 + 2,
      name: "Cơm chay",
      description: "Rau củ",
      price: 0,
      imageUrl: "https://invalid.example.test/food.jpg",
      availabilityQuantity: 0,
      restaurant: { id },
      category: { id: id * 10 + 1, name: "Món chính" },
      menuOptionGroups: [],
    },
  ]);
  private receipts = new Set([101, 201]);
  private nextId = 30000;
  private category(id: number, owner: number) {
    const item = this.categories.find((item) => item.id === id);
    if (!item) throw new RestaurantApiError("The category was not found.", 404);
    if (item.restaurant?.id !== owner)
      throw new RestaurantApiError("This category belongs to another store.", 403);
    return item;
  }
  private dish(id: number, owner: number) {
    const item = this.dishes.find((item) => item.id === id);
    if (!item) throw new RestaurantApiError("The dish was not found.", 404);
    if (item.restaurant?.id !== owner)
      throw new RestaurantApiError("This dish belongs to another store.", 403);
    return item;
  }
  private groups(
    input: GroupWrite[],
    old: MenuGroupDto[] = [],
  ): MenuGroupDto[] {
    const seen = new Set<number>();
    return input.map((group) => {
      const persisted =
        group.id === null
          ? undefined
          : old.find((item) => item.id === group.id);
      if (group.id !== null && (!persisted || seen.has(group.id)))
        throw new RestaurantApiError(
          "An option group is not of this dish, or is there twice.",
          400,
        );
      if (group.id !== null) seen.add(group.id);
      const optionIds = new Set<number>();
      return {
        id: group.id ?? ++this.nextId,
        name: group.groupName,
        ...(group.minChoices !== undefined
          ? { minChoices: group.minChoices }
          : {}),
        ...(group.maxChoices !== undefined
          ? { maxChoices: group.maxChoices }
          : {}),
        menuOptions: group.menuOptions.map((option) => {
          const previous =
            option.id === null
              ? undefined
              : persisted?.menuOptions.find((item) => item.id === option.id);
          if (option.id !== null && (!previous || optionIds.has(option.id)))
            throw new RestaurantApiError(
              "An option is not of this group, or is there twice.",
              400,
            );
          if (option.id !== null) optionIds.add(option.id);
          return {
            id: option.id ?? ++this.nextId,
            name: option.name,
            priceAdjustment: option.priceAdjustment,
            available: option.isAvailable ?? previous?.available ?? true,
          };
        }),
      };
    });
  }
  handle(
    request: HttpRequest,
    path: string,
    owner: number,
  ): { data: unknown } | undefined {
    if (path === "/api/v1/dishes" && request.method === "POST") {
      const parsed = dishWriteFromWire(request.body, true);
      if (!parsed.success)
        throw new RestaurantApiError(
          parsed.error.issues.map((issue) => issue.message).join("; "),
          400,
        );
      const { restaurant, category, menuOptionGroups, ...fields } = parsed.data;
      if (restaurant.id !== owner)
        throw new RestaurantApiError("You cannot add this dish.", 403);
      const target = this.category(category.id, owner);
      const groups = this.groups(menuOptionGroups ?? []);
      const item: DishDto = {
        ...fields,
        id: ++this.nextId,
        restaurant: { id: owner },
        category: { id: target.id, name: target.name },
        menuOptionGroups: groups,
      };
      this.dishes.push(item);
      return { data: clone(item) };
    }
    if (path === "/api/v1/dishes" && request.method === "PUT") {
      const parsed = dishWriteFromWire(request.body, false);
      if (!parsed.success)
        throw new RestaurantApiError(
          parsed.error.issues.map((issue) => issue.message).join("; "),
          400,
        );
      const { id, restaurantId, categoryId, menuOptionGroups, ...fields } =
        parsed.data;
      if (restaurantId !== owner)
        throw new RestaurantApiError("You cannot change this dish.", 403);
      const item = this.dish(id, owner);
      const category =
        categoryId === undefined
          ? item.category
          : this.category(categoryId, owner);
      // Validate the entire child graph before replacing any persisted object.
      const groups =
        menuOptionGroups === undefined
          ? item.menuOptionGroups
          : this.groups(menuOptionGroups, item.menuOptionGroups);
      const updated = {
        ...item,
        ...fields,
        category: category
          ? { id: category.id, name: category.name }
          : undefined,
        menuOptionGroups: groups,
      };
      this.dishes = this.dishes.map((dish) =>
        dish.id === id ? updated : dish,
      );
      return { data: clone(updated) };
    }
    const availability = /^\/api\/v1\/dishes\/([1-9]\d*)\/availability$/.exec(path);
    if (availability && request.method === "PUT") {
      const quantity = isRecord(request.body) ? request.body.quantity : undefined;
      if (typeof quantity !== "number" || !Number.isInteger(quantity) || quantity < 0)
        throw new RestaurantApiError("The number of portions is not valid", 400);
      const item = this.dish(Number(availability[1]), owner);
      item.availabilityQuantity = quantity;
      return { data: clone(item) };
    }
    const deleteDish = /^\/api\/v1\/dishes\/([1-9]\d*)$/.exec(path);
    if (deleteDish && request.method === "DELETE") {
      const item = this.dish(Number(deleteDish[1]), owner);
      if (this.receipts.has(item.id))
        throw new RestaurantApiError(
          "A dish with a stock history cannot be deleted. Set its stock to 0 to stop selling it.",
          409,
        );
      this.dishes = this.dishes.filter((dish) => dish.id !== item.id);
      return { data: null };
    }
    if (
      path === "/api/v1/dish-categories" &&
      ["POST", "PUT"].includes(request.method)
    ) {
      const body = request.body;
      if (
        !isRecord(body) ||
        !isRecord(body.restaurant) ||
        body.restaurant.id !== owner
      )
        throw new RestaurantApiError("The store is not valid.", 403);
      const { id, restaurant: _, ...fields } = body;
      if (request.method === "POST" && id !== 0)
        throw new RestaurantApiError(
          "A new category has the id 0.",
          400,
        );
      const parsed = categorySchema.safeParse(fields);
      if (!parsed.success)
        throw new RestaurantApiError(
          parsed.error.issues.map((issue) => issue.message).join("; "),
          400,
        );
      if (request.method === "PUT") {
        const item = this.category(Number(id), owner);
        Object.assign(item, parsed.data);
        for (const dish of this.dishes)
          if (dish.category?.id === item.id) dish.category.name = item.name;
        return { data: clone(item) };
      }
      const item = {
        ...parsed.data,
        id: ++this.nextId,
        restaurant: { id: owner },
      };
      this.categories.push(item);
      return { data: clone(item) };
    }
    const deleteCategory = /^\/api\/v1\/dish-categories\/([1-9]\d*)$/.exec(
      path,
    );
    if (deleteCategory && request.method === "DELETE") {
      const item = this.category(Number(deleteCategory[1]), owner);
      if (this.dishes.some((dish) => dish.category?.id === item.id))
        throw new RestaurantApiError("Only an empty category can be deleted.", 409);
      this.categories = this.categories.filter(
        (category) => category.id !== item.id,
      );
      return { data: null };
    }
    const list =
      /^\/api\/v1\/(dishes|dish-categories)\/restaurant\/([1-9]\d*)$/.exec(
        path,
      );
    const tree = /^\/api\/v1\/restaurants\/([1-9]\d*)\/menu$/.exec(path);
    const mine = path === "/api/v1/restaurants/my-restaurant/menu";
    if ((list || tree || mine) && request.method === "GET") {
      if (!mine && Number(list?.[2] ?? tree?.[1]) !== owner)
        throw new RestaurantApiError("You cannot see this menu.", 403);
      const categories = this.categories
        .filter((item) => item.restaurant?.id === owner)
        .sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0));
      const dishes = this.dishes
        .filter((item) => item.restaurant?.id === owner)
        .map((item) => ({
          ...item,
          menuOptionGroupCount: item.menuOptionGroups?.length ?? 0,
        }));
      if (tree || mine)
        return {
          data: clone({
            id: owner,
            name: `Store ${owner}`,
            dishes: categories.map((category) => ({
              id: category.id,
              name: category.name,
              dishes: dishes
                .filter((dish) => dish.category?.id === category.id),
            })),
          }),
        };
      return {
        data: clone(
          list?.[1] === "dishes" ? dishes : categories,
        ),
      };
    }
    const detail = /^\/api\/v1\/dishes\/([1-9]\d*)$/.exec(path);
    if (detail && request.method === "GET")
      return {
        data: clone(this.dish(Number(detail[1]), owner)),
      };
    return undefined;
  }
}
