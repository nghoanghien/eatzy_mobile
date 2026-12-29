import type { CategoryDto, DishDto } from "@repo/types/restaurant-contract/menu";

// A store that has been working with Eatzy for a while, to look at the app with. The tests keep to the two dishes of
// `MockMenu`.

const photo = (id: string) => `https://images.unsplash.com/photo-${id}?w=600&q=80`;

/** Of every store: `at` is added to a hundred times its id. */
export const SAMPLE_DISHES = [
  { at: 1, name: "Cơm gà", part: 1, price: 45000, left: 24, about: "Cơm gà và rau theo mùa", photo: "" },
  { at: 2, name: "Cơm chay", part: 1, price: 39000, left: 18, about: "Rau củ kho nấm và đậu hũ", photo: "" },
  {
    at: 11,
    name: "Cơm tấm sườn bì chả",
    part: 1,
    price: 55000,
    left: 42,
    about: "Sườn nướng than, bì, chả trứng, mỡ hành",
    photo: photo("1544025162-d76694265947"),
  },
  {
    at: 12,
    name: "Bún thịt nướng",
    part: 1,
    price: 49000,
    left: 30,
    about: "Thịt nướng sả, chả giò, đậu phộng, rau thơm",
    photo: photo("1555939594-58d7cb561ad1"),
  },
  {
    at: 13,
    name: "Phở bò tái",
    part: 1,
    price: 60000,
    left: 26,
    about: "Nước dùng hầm xương 12 tiếng",
    photo: photo("1582878826629-297527132b04"),
  },
  {
    at: 14,
    name: "Gà sốt cay",
    part: 1,
    price: 59000,
    left: 15,
    about: "Đùi gà chiên giòn, sốt cay ngọt",
    photo: photo("1547592180-85f173990554"),
  },
  {
    at: 21,
    name: "Trà đào cam sả",
    part: 2,
    price: 29000,
    left: 60,
    about: "Đào ngâm, cam tươi và sả",
    photo: photo("1513558161293-cdaf765ed2fd"),
  },
  { at: 22, name: "Cà phê sữa đá", part: 2, price: 25000, left: 48, about: "Robusta pha phin, sữa đặc", photo: "" },
];

export function fullMenu(owner: number, categories: CategoryDto[], first: DishDto[]): DishDto[] {
  return SAMPLE_DISHES.map(({ at, name, part, price, left, about, photo: imageUrl }) => {
    const id = owner * 100 + at;
    const category = categories.find((item) => item.id === owner * 10 + part);
    return {
      ...(first.find((dish) => dish.id === id) ?? { menuOptionGroups: [] }),
      id,
      name,
      description: about,
      price,
      imageUrl,
      availabilityQuantity: left,
      restaurant: { id: owner },
      category: { id: owner * 10 + part, name: category?.name ?? "" },
    };
  });
}

/** `at` is added to a thousand times the id of the store. Costs are in đ for one unit. */
export const SAMPLE_INGREDIENTS = [
  { at: 1, name: "Sườn cốt lết", unit: "g", cost: 135, keeps: 3, pack: 1000, least: 3000, by: 1, spare: 1, has: 1800 },
  {
    at: 2,
    name: "Đùi gà rút xương",
    unit: "g",
    cost: 92,
    keeps: 3,
    pack: 1000,
    least: 2000,
    by: 1,
    spare: 1,
    has: 7400,
  },
  { at: 3, name: "Thịt bò tái", unit: "g", cost: 240, keeps: 2, pack: 500, least: 1000, by: 1, spare: 1, has: 3100 },
  { at: 4, name: "Gạo tấm", unit: "g", cost: 22, keeps: 90, pack: 25000, least: 25000, by: 2, spare: 5, has: 46000 },
  { at: 5, name: "Bún tươi", unit: "g", cost: 16, keeps: 1, pack: 1000, least: 3000, by: 2, spare: 0, has: 5200 },
  { at: 6, name: "Rau thơm các loại", unit: "g", cost: 38, keeps: 2, pack: 500, least: 500, by: 3, spare: 0, has: 620 },
  { at: 7, name: "Nước mắm", unit: "ml", cost: 58, keeps: 365, pack: 1000, least: 5000, by: 2, spare: 7, has: 8200 },
  { at: 8, name: "Đào ngâm", unit: "g", cost: 95, keeps: 180, pack: 820, least: 1640, by: 2, spare: 3, has: 2900 },
  { at: 9, name: "Trứng gà", unit: "cái", cost: 3400, keeps: 14, pack: 30, least: 60, by: 3, spare: 2, has: 96 },
  {
    at: 10,
    name: "Hộp giấy 2 ngăn",
    unit: "cái",
    cost: 1500,
    keeps: null,
    pack: 50,
    least: 200,
    by: 2,
    spare: 3,
    has: 0,
  },
] as const;

export const SAMPLE_SUPPLIERS = [
  {
    at: 1,
    name: "Thịt sạch Minh Phú",
    phone: "0900000101",
    days: 1,
    until: "16:00",
    note: "Delivers before 6 in the morning",
  },
  { at: 2, name: "Tạp hóa sỉ Hòa Bình", phone: "0900000102", days: 2, until: "18:30", note: "" },
  { at: 3, name: "Rau sạch Củ Chi", phone: "", days: 1, until: "20:00", note: "Closed on Sundays" },
];

/** Dish, ingredient, how much of it for one portion, and how much of that is lost. */
export const SAMPLE_RECIPES: [dish: number, ingredient: number, qty: number, waste: number][] = [
  [11, 1, 160, 0.08],
  [11, 4, 180, 0.02],
  [11, 9, 1, 0.03],
  [11, 7, 30, 0],
  [11, 10, 1, 0],
  [12, 5, 200, 0.05],
  [12, 1, 90, 0.08],
  [12, 6, 40, 0.15],
  [13, 3, 90, 0.05],
  [13, 6, 25, 0.15],
  [14, 2, 220, 0.1],
  [14, 10, 1, 0],
  [1, 2, 150, 0.1],
  [1, 4, 180, 0.02],
  [21, 8, 60, 0.02],
];

export const SAMPLE_COSTS: Record<number, { cost: number | null; keeps: string | null }> = {
  1: { cost: 19800, keeps: "HIGH" },
  2: { cost: null, keeps: null },
  11: { cost: 35200, keeps: "HIGH" },
  12: { cost: 19400, keeps: "MEDIUM" },
  13: { cost: 24000, keeps: "HIGH" },
  14: { cost: 23800, keeps: "MEDIUM" },
  21: { cost: 5900, keeps: "LOW" },
  22: { cost: 8000, keeps: "LOW" },
};
