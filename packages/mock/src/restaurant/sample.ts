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

/** `at` is added to a thousand times the id of the store. */
export const SAMPLE_SUPPLIERS = [
  { at: 1, name: "Thịt sạch Minh Phú", phone: "0900000101", days: 1, until: "16:00", note: "Giao trước 6 giờ sáng" },
  { at: 2, name: "Tạp hóa sỉ Hòa Bình", phone: "0900000102", days: 2, until: "18:30", note: "" },
  { at: 3, name: "Rau sạch Củ Chi", phone: "", days: 1, until: "20:00", note: "Nghỉ chủ nhật" },
];
