import type { HttpRequest } from "../services/restaurant-api/contracts";
import type { CategoryDto, DishDto, MenuTreeDto } from "../services/restaurant-api/menu";
import { RestaurantApiError } from "../services/restaurant-api/errors";

const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value));
export class MockMenu {
  private categories: CategoryDto[] = [1, 2].flatMap(id => [
    { id: id * 10 + 1, name: "Món chính", restaurant: { id }, displayOrder: 0 },
    { id: id * 10 + 2, name: "Đồ uống", restaurant: { id }, displayOrder: 1 },
  ]);
  private dishes: DishDto[] = [1, 2].flatMap(id => [
    { id: id * 100 + 1, name: "Cơm gà", description: "Cơm gà và rau theo mùa", price: 45000, imageUrl: "", availabilityQuantity: 12, restaurant: { id }, category: { id: id * 10 + 1, name: "Món chính" }, menuOptionGroups: [{ id: id * 1000 + 1, name: "Thêm món", minChoices: 0, maxChoices: 1, menuOptions: [{ id: id * 10000 + 1, name: "Không thêm", priceAdjustment: 0, available: true }, { id: id * 10000 + 2, name: "Trứng", priceAdjustment: 5000, available: false }] }] },
    { id: id * 100 + 2, name: "Cơm chay", description: "Rau củ", price: 0, imageUrl: "https://invalid.example.test/food.jpg", availabilityQuantity: 0, restaurant: { id }, category: { id: id * 10 + 1, name: "Món chính" }, menuOptionGroups: [] },
  ]);
  private receipts = new Set([101, 201]);
  private nextId = 30000;
  private category(id: number, owner: number) {
    const item = this.categories.find(item => item.id === id);
    if (!item) throw new RestaurantApiError("Không tìm thấy danh mục.", 404);
    if (item.restaurant?.id !== owner) throw new RestaurantApiError("Danh mục thuộc nhà hàng khác.", 403);
    return item;
  }
  private dish(id: number, owner: number) {
    const item = this.dishes.find(item => item.id === id);
    if (!item) throw new RestaurantApiError("Không tìm thấy món.", 404);
    if (item.restaurant?.id !== owner) throw new RestaurantApiError("Món thuộc nhà hàng khác.", 403);
    return item;
  }
  handle(request: HttpRequest, path: string, owner: number): { data: unknown } | undefined {
    const list = /^\/api\/v1\/(dishes|dish-categories)\/restaurant\/([1-9]\d*)$/.exec(path);
    const tree = /^\/api\/v1\/restaurants\/([1-9]\d*)\/menu$/.exec(path);
    if ((list || tree) && request.method === "GET") {
      if (Number(list?.[2] ?? tree?.[1]) !== owner) throw new RestaurantApiError("Không có quyền xem thực đơn này.", 403);
      const categories = this.categories.filter(item => item.restaurant?.id === owner).sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0));
      const dishes = this.dishes.filter(item => item.restaurant?.id === owner).map(item => ({ ...item, menuOptionGroupCount: item.menuOptionGroups?.length ?? 0 }));
      if (tree) return { data: clone({ id: owner, name: `Nhà hàng ${owner}`, dishes: categories.map(category => ({ id: category.id, name: category.name, dishes: dishes.filter(dish => dish.category?.id === category.id) })) } satisfies MenuTreeDto) };
      return { data: clone(list?.[1] === "dishes" ? dishes.map(({ menuOptionGroups: _, ...item }) => item) : categories) };
    }
    const detail = /^\/api\/v1\/dishes\/([1-9]\d*)$/.exec(path);
    if (detail && request.method === "GET") return { data: clone(this.dish(Number(detail[1]), owner)) };
    return undefined;
  }
}
