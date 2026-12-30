import type {
  RestaurantDto,
  RestaurantOrderDto,
  SessionUser,
} from "@repo/types/restaurant-contract/contracts";
import type { StaffRole } from "@repo/types/restaurant-contract/staff";

export type MockAccount = {
  user: SessionUser;
  password: string;
  restaurantId?: number;
  /** Signed up, but the code from the email has not been entered. */
  isUnconfirmed?: boolean;
  /** Works for the store. Without it the account owns it. */
  staff?: { id: number; role: StaffRole; isActive: boolean; createdAt: string };
};

const member = (
  id: number,
  name: string,
  email: string,
  role: StaffRole,
  isActive = true,
): MockAccount => ({
  user: { id, name, email, role: { id: 3, name: "RESTAURANT" } },
  password: "eatzy123",
  restaurantId: 1,
  staff: { id: id - 110, role, isActive, createdAt: "2026-11-02T02:00:00Z" },
});
// Synthetic development credentials only. The server fixture, never a UI role
// parameter, determines the role and restaurant ownership.
export function createFixtures(orderCountPerRestaurant = 5) {
  const accounts: MockAccount[] = [
    {
      user: {
        id: 101,
        name: "Chủ quán A",
        email: "restaurant.a@example.test",
        role: { id: 3, name: "RESTAURANT" },
      },
      password: "eatzy123",
      restaurantId: 1,
    },
    {
      user: {
        id: 102,
        name: "Chủ quán B",
        email: "restaurant.b@example.test",
        role: { id: 3, name: "RESTAURANT" },
      },
      password: "eatzy123",
      restaurantId: 2,
    },
    {
      user: {
        id: 103,
        name: "Khách mẫu",
        email: "customer@example.test",
        role: { id: 1, name: "CUSTOMER" },
      },
      password: "eatzy123",
    },
    member(111, "Trần Thu Hà", "manager.a@example.test", "MANAGER"),
    member(112, "Lê Minh Quân", "cashier.a@example.test", "CASHIER"),
    member(113, "Phạm Văn Bếp", "kitchen.a@example.test", "KITCHEN"),
    member(114, "Võ Ngọc Lan", "locked.a@example.test", "CASHIER", false),
  ];
  const restaurants: RestaurantDto[] = [
    {
      id: 1,
      name: "Bếp Mẫu A",
      slug: "bep-mau-a",
      address: "Địa chỉ quán mẫu A",
      status: "OPEN",
      description: "Cơm nhà và món ăn theo mùa.",
      latitude: 10.77,
      longitude: 106.69,
      contactPhone: "0900000001",
      avatarUrl: "",
      coverImageUrl: undefined,
      schedule: JSON.stringify([
        {
          day: "Thứ 2",
          isOpen: true,
          shifts: [
            { open: "08:00", close: "12:00" },
            { open: "13:00", close: "22:00" },
          ],
        },
        { day: "Chủ Nhật", isOpen: false, shifts: [] },
      ]),
      owner: { id: 101, name: "Chủ quán A" },
      commissionRate: 0.2,
    },
    {
      id: 2,
      name: "Bếp Mẫu B",
      slug: "bep-mau-b",
      address: "Địa chỉ quán mẫu B",
      status: "CLOSED",
      description: undefined,
      latitude: undefined,
      longitude: undefined,
      contactPhone: undefined,
      avatarUrl: undefined,
      coverImageUrl: undefined,
      schedule: "invalid-schedule",
      owner: { id: 102, name: "Chủ quán B" },
      commissionRate: 0,
    },
  ];
  const orders: RestaurantOrderDto[] = restaurants.flatMap((restaurant) =>
    Array.from(
      { length: orderCountPerRestaurant },
      (_, index): RestaurantOrderDto => ({
        id: restaurant.id * 1000 + index + 1,
        restaurant: { id: restaurant.id, name: restaurant.name },
        customer: { id: 201 + index, name: `Khách mẫu ${index + 1}` },
        orderStatus: ["PENDING", "PREPARING", "READY", "DELIVERED", "REJECTED"][
          index % 5
        ]!,
        workflowStatus: "ACTIVE",
        specialInstructions: index === 0 ? "Không lấy muỗng nhựa" : "",
        deliveryAddress: `Địa chỉ giao mẫu ${index + 1}`,
        deliveryLatitude: 10.77,
        deliveryLongitude: 106.69,
        distance: 0,
        subtotal: 35000,
        deliveryFee: 15000,
        discountAmount: 0,
        totalAmount: 50000,
        restaurantCommissionAmount: 7000,
        restaurantNetEarning: 28000,
        paymentMethod:
          index < 5
            ? "COD"
            : ["COD", "cod", "VNPAY", "WALLET", "CASH"][index % 5]!,
        paymentStatus: index === 3 ? "PAID" : "PENDING",
        createdAt: new Date(
          Date.UTC(2026, 11, index < 5 ? 22 : 20, index + 1),
        ).toISOString(),
        assignedAt: undefined,
        driverOfferExpiresAt: undefined,
        orderItems: [
          {
            id: restaurant.id * 10000 + index + 1,
            dish: {
              id: restaurant.id * 10,
              name: `Món mẫu ${restaurant.id}`,
              price: 35000,
            },
            quantity: 1,
            priceAtPurchase: 35000,
            orderItemOptions: [
              {
                id: 400 + index,
                menuOption: {
                  id: 42,
                  name: "Tùy chọn miễn phí",
                  priceAdjustment: 0,
                },
              },
            ],
          },
        ],
      }),
    ),
  );
  return { accounts, restaurants, orders };
}
