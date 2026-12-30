import type {
  Admin,
  AdminArea,
  DriverKycRevision,
  DriverProfile,
  FoodType,
  IncomingTransfer,
  OrderResponse,
  Restaurant,
  ResCustomerProfileDTO,
  SystemParameter,
  VerificationStatus,
  Voucher,
  WalletTransactionResponse,
} from "@repo/types";
import { DiscountType } from "@repo/types";

/** Made up once at start: enough rows to scroll, search and filter, with dates that end today. */
const DAY = 86_400_000;
const HOUR = 3_600_000;

const photo = (id: string, width = 600) => `https://images.unsplash.com/photo-${id}?w=${width}&q=80`;

const FACES = [
  "1507003211169-0a1dd7228f2d",
  "1500648767791-00dcc994a43e",
  "1534528741775-53994a69daeb",
  "1494790108377-be9c29b29330",
  "1438761681033-6461ffad8d80",
  "1472099645785-5658abf4ff4e",
  "1544005313-94ddf0286df2",
  "1506794778202-cad84cf45f1d",
  "1517841905240-472988babdf9",
  "1531427186611-ecfd6d936c79",
];

const FAMILY = ["Nguyễn", "Trần", "Lê", "Phạm", "Hoàng", "Huỳnh", "Võ", "Đặng", "Bùi", "Đỗ", "Ngô", "Dương"];
const MIDDLE = ["Văn", "Thị", "Minh", "Hoàng", "Quốc", "Ngọc", "Thanh", "Gia", "Đức", "Khánh"];
const GIVEN = [
  "An",
  "Bình",
  "Châu",
  "Dũng",
  "Giang",
  "Hà",
  "Hùng",
  "Khoa",
  "Lan",
  "Linh",
  "Long",
  "Mai",
  "Nam",
  "Ngân",
];
const LAST = ["Phong", "Phúc", "Quân", "Quyên", "Sơn", "Tâm", "Thảo", "Trang", "Trung", "Tuấn", "Vy", "Yến"];
const GIVENS = [...GIVEN, ...LAST];

const STREETS = [
  "Nguyễn Huệ",
  "Lê Lợi",
  "Trần Hưng Đạo",
  "Võ Văn Tần",
  "Cách Mạng Tháng 8",
  "Phan Xích Long",
  "Lê Văn Sỹ",
];
const DISTRICTS = ["Quận 1", "Quận 3", "Quận 5", "Quận 7", "Bình Thạnh", "Phú Nhuận", "Tân Bình", "Thủ Đức"];
const HOMETOWNS = ["Hà Nội", "Đà Nẵng", "Cần Thơ", "Huế", "Nghệ An", "Đồng Nai", "Bến Tre", "Lâm Đồng", "Khánh Hòa"];

const STORES: [name: string, type: string, avatar: string, cover: string][] = [
  ["Phở Hà Nội", "Pho & Noodles", "1582878826629-29b7ad1cdc43", "1591814468924-caf88d1232e1"],
  ["Cơm Tấm Ba Ghiền", "Broken Rice", "1546069901-ba9599a7e63c", "1544025162-d76694265947"],
  ["Sushi Sakura", "Japanese", "1611143669185-af224c5e3252", "1579871494447-9811cf80d66c"],
  ["Pizza Bella Italia", "Pizza & Pasta", "1571091718767-18b5b1457add", "1621996346565-e3dbc646d9a9"],
  ["Bún Bò Huế Cô Ba", "Pho & Noodles", "1569058242253-92a9c755a0ec", "1555939594-58d7cb561ad1"],
  ["Café De Paris", "Coffee", "1544787219-7f47ccb76574", "1559339352-11d035aa65de"],
  ["Seoul BBQ House", "Korean", "1555396273-367ea4eb4db5", "1555939594-58d7cb561ad1"],
  ["Thai Spice Kitchen", "Thai", "1569058242253-92a9c755a0ec", "1533089860892-a7c6f0a88666"],
  ["Burger Brothers", "Burger", "1550547660-d9450f859349", "1568901346375-23c9450c58cd"],
  ["Dim Sum Palace", "Trung Hoa", "1556761223-4c4282c73f77", "1559339352-11d035aa65de"],
  ["Bếp Địa Trung Hải", "European", "1546069901-ba9599a7e63c", "1533089860892-a7c6f0a88666"],
  ["Bánh Mì Hòa Mã", "Banh Mi", "1571091718767-18b5b1457add", "1568901346375-23c9450c58cd"],
  ["Lẩu Tom Yum", "Thai", "1555396273-367ea4eb4db5", "1591814468924-caf88d1232e1"],
  ["Gà Rán Giòn Rụm", "Fried Chicken", "1550547660-d9450f859349", "1568901346375-23c9450c58cd"],
  ["Trà Sữa Nhà Mây", "Milk Tea", "1544787219-7f47ccb76574", "1563805042-7684c019e1cb"],
  ["Hải Sản Bé Mặn", "Seafood", "1615141982883-c7ad0e69fd62", "1579871494447-9811cf80d66c"],
  ["Tiệm Bánh Hoa Sữa", "Bakery", "1587314168485-3236d6710814", "1563805042-7684c019e1cb"],
  ["Bún Đậu Mẹt Tre", "Pho & Noodles", "1569058242253-92a9c755a0ec", "1544025162-d76694265947"],
  ["Mì Quảng Bà Vị", "Pho & Noodles", "1582878826629-29b7ad1cdc43", "1591814468924-caf88d1232e1"],
  ["Ốc Đào Đêm", "Seafood", "1615141982883-c7ad0e69fd62", "1555939594-58d7cb561ad1"],
  ["Chay An Lạc", "Vegetarian", "1546069901-ba9599a7e63c", "1533089860892-a7c6f0a88666"],
  ["Bò Né Lệ Hồng", "Vietnamese", "1555396273-367ea4eb4db5", "1544025162-d76694265947"],
  ["Kem Tươi Bạch Đằng", "Dessert", "1587314168485-3236d6710814", "1563805042-7684c019e1cb"],
  ["Cháo Lòng Cô Út", "Vietnamese", "1582878826629-29b7ad1cdc43", "1591814468924-caf88d1232e1"],
];

const DISHES = ["Special set", "Family combo", "Side dish", "Seasonal juice", "Regular set", "Dessert"];

const SCHEDULE = ["Mon - Fri: 07:00 - 22:00", "Sat: 07:00 - 23:00", "Sun: 08:00 - 22:30"].join("\n");

export interface AdminUser {
  id: number;
  name: string;
  email: string;
  phoneNumber: string;
  isActive: boolean;
  avatar?: string;
  address?: string;
  gender: "MALE" | "FEMALE";
  age: number;
  role: { id: number; name: string };
  createdAt: string;
}

/** An admin of the sample data. */
export type AdminAccount = Admin & { password: string };
/** Of every sample account. */
export const SAMPLE_PASSWORD = "eatzy123";

const ADMINS: [name: string, email: string, areas: AdminArea[] | "ALL", isActive?: boolean][] = [
  ["Trần Super Admin", "superadmin@eatzy.vn", "ALL"],
  ["Phạm Quỳnh Anh", "finance.admin@eatzy.vn", ["FINANCE"]],
  ["Lê Minh Khoa", "partner.admin@eatzy.vn", ["STORES", "DRIVERS"]],
  ["Ngô Bảo Châu", "main.admin@eatzy.vn", "ALL"],
  ["Đỗ Hải Yến", "promo.admin@eatzy.vn", ["OVERVIEW", "PROMOTIONS"], false],
];

/** The profile keeps the documents; the revisions keep what was sent in and when. */
export interface AdminSeed {
  admins: AdminAccount[];
  users: AdminUser[];
  restaurants: (Restaurant & { id: number; createdAt: string })[];
  drivers: (DriverProfile & { createdAt: string })[];
  revisions: DriverKycRevision[];
  customers: ResCustomerProfileDTO[];
  orders: OrderResponse[];
  transactions: WalletTransactionResponse[];
  vouchers: Voucher[];
  configs: SystemParameter[];
  foodTypes: FoodType[];
  /** The latest first. */
  transfers: IncomingTransfer[];
}

const CONFIGS: [key: string, value: string, description: string][] = [
  ["RESTAURANT_COMMISSION_RATE", "15", "Share of every order that the platform takes from the store"],
  ["DRIVER_COMMISSION_RATE", "20", "Share of the delivery fee that the platform takes from the driver"],
  ["DELIVERY_BASE_FEE", "15000", "Delivery fee for the base distance"],
  ["DELIVERY_BASE_DISTANCE", "2", "Distance included in the base fee"],
  ["DELIVERY_PER_KM_FEE", "5000", "Added for every km beyond the base distance"],
  ["DELIVERY_MIN_FEE", "12000", "Lowest delivery fee of an order"],
  ["DRIVER_SEARCH_RADIUS_KM", "5", "How far around the store drivers are searched for"],
  ["DRIVER_ACCEPT_TIMEOUT_SEC", "30", "Time to accept an order before it goes to another driver"],
  ["MAX_RESTAURANT_DISTANCE_KM", "20", "Longest distance from the store to the customer"],
  ["RESTAURANT_RESPONSE_TIMEOUT_MINUTES", "10", "Time the store has to confirm an order"],
  ["DRIVER_ASSIGNMENT_TIMEOUT_MINUTES", "15", "Time to find a driver before the order is cancelled"],
  ["SUPPORT_HOTLINE", "1900 1234", "Support number shown in the apps"],
  ["MAINTENANCE_MODE", "false", "Stops all new orders during maintenance"],
];

/** Behind the Home page: the cover of the first store of that type. */
const FOOD_TYPES = [...new Set(STORES.map(([, type]) => type))].map((name, i): FoodType => ({
  id: i + 1,
  name,
  slug: name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
  image: photo(STORES.find(([, type]) => type === name)![3], 1200),
  displayOrder: i + 1,
}));

export function createAdminSeed(now = Date.now()): AdminSeed {
  // Always the same numbers, whatever the day
  let seed = 20261226;
  const random = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
  const between = (low: number, high: number) => Math.floor(low + random() * (high - low + 1));
  const pick = <T>(list: readonly T[]): T => list[Math.floor(random() * list.length)]!;
  const iso = (ago: number) => new Date(now - ago).toISOString();
  const digits = (count: number) => Array.from({ length: count }, () => between(0, 9)).join("");

  const users: AdminUser[] = [];
  const addUser = (id: number, role: string, isActive = true): AdminUser => {
    const isWoman = random() < 0.4;
    const name = `${pick(FAMILY)} ${isWoman ? pick(["Thị", "Ngọc", "Khánh"]) : pick(MIDDLE)} ${pick(GIVENS)}`;
    const user: AdminUser = {
      id,
      name,
      email: `${role.toLowerCase()}${id}@eatzy.vn`,
      phoneNumber: `09${digits(8)}`,
      isActive,
      avatar: id % 4 === 0 ? undefined : photo(FACES[id % FACES.length]!, 200),
      address: `${between(1, 400)} ${pick(STREETS)}, ${pick(DISTRICTS)}, TP. Hồ Chí Minh`,
      gender: isWoman ? "FEMALE" : "MALE",
      age: between(20, 48),
      role: { id: { CUSTOMER: 1, RESTAURANT: 2, DRIVER: 3 }[role] ?? 1, name: `ROLE_${role}` },
      createdAt: iso(between(10, 700) * DAY),
    };
    users.push(user);
    return user;
  };

  const restaurants = STORES.map(([name, type, avatar, cover], i) => {
    const owner = addUser(200 + i, "RESTAURANT", i % 9 !== 7);
    const stars = [between(0, 8), between(1, 12), between(6, 40), between(30, 160), between(80, 420)];
    const reviews = stars.reduce((sum, n) => sum + n, 0);
    const status = (
      i % 9 === 7 ? "LOCKED" : i % 11 === 5 ? "PENDING" : i % 4 === 2 ? "CLOSED" : "OPEN"
    ) as Restaurant["status"];
    return {
      id: 101 + i,
      name,
      slug: name
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/đ/gi, "d")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-"),
      address: `${between(1, 400)} ${pick(STREETS)}, ${pick(DISTRICTS)}, TP. Hồ Chí Minh`,
      description: `${type}, made fresh every day and delivered hot within 5 km.`,
      latitude: 10.762622 + (random() - 0.5) / 12,
      longitude: 106.660172 + (random() - 0.5) / 12,
      contactPhone: `028${digits(8)}`,
      status,
      commissionRate: pick([10, 12, 15, 18]),
      oneStarCount: stars[0],
      twoStarCount: stars[1],
      threeStarCount: stars[2],
      fourStarCount: stars[3],
      fiveStarCount: stars[4],
      reviewCount: reviews,
      averageRating: Math.round((stars.reduce((sum, n, at) => sum + n * (at + 1), 0) / reviews) * 10) / 10,
      schedule: SCHEDULE,
      avatarUrl: photo(avatar, 200),
      coverImageUrl: photo(cover, 900),
      owner: { id: owner.id, name: owner.name, isActive: owner.isActive },
      restaurantTypes: { id: FOOD_TYPES.find(({ name: known }) => known === type)!.id, name: type },
      createdAt: iso((30 + i * 17) * DAY),
    };
  });

  const papers = {
    card: photo("1589829545856-d10d557cf95f"),
    paper: photo("1450101499163-c8848c66ca85"),
    bike: photo("1558981806-ec527fa84c39"),
    bank: photo("1563013544-824ae1b704d3"),
  };
  const drivers = Array.from({ length: 34 }, (_, i) => {
    const user = addUser(300 + i, "DRIVER", i % 10 !== 9);
    const isApproved = i % 5 !== 0;
    const state = (at: number): VerificationStatus =>
      isApproved ? "APPROVED" : (i + at) % 6 === 0 ? "REJECTED" : (i + at) % 2 ? "PENDING" : "APPROVED";
    const [brand, model] = pick([
      ["Honda", "Wave Alpha"],
      ["Honda", "Vision"],
      ["Yamaha", "Sirius"],
      ["Yamaha", "Exciter 155"],
      ["VinFast", "Feliz S"],
      ["Suzuki", "Raider"],
    ] as const);
    return {
      id: 501 + i,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phoneNumber: user.phoneNumber,
        isActive: user.isActive,
        gender: user.gender,
        age: user.age,
        address: user.address,
      },
      status: (["AVAILABLE", "BUSY", "OFFLINE"] as const)[i % 3]!,
      vehicleDetails: `${brand} ${model}`,
      averageRating: between(38, 50) / 10,
      codLimit: between(1, 10) * 500_000,
      completedTrips: between(12, 2400),
      kycEligible: isApproved,
      kycRevisionState: { activeRevisionNumber: 1, legacyApproved: isApproved, pendingRevision: null },
      national_id_front: papers.card,
      national_id_back: papers.card,
      national_id_number: `079${digits(9)}`,
      national_id_status: state(0),
      profile_photo: photo(FACES[i % FACES.length]!, 400),
      profile_photo_status: state(1),
      driver_license_image: papers.card,
      driver_license_number: `79${digits(10)}`,
      driver_license_class: pick(["A1", "A2"]),
      driver_license_expiry: "2031-06-30",
      driver_license_status: state(2),
      bank_name: pick(["Vietcombank", "Techcombank", "MB Bank", "ACB", "BIDV"]),
      bank_branch: pick(DISTRICTS),
      bank_account_holder: user.name.toUpperCase(),
      bank_account_number: digits(12),
      tax_code: digits(10),
      bank_account_image: papers.bank,
      bank_account_status: state(3),
      vehicle_type: brand === "VinFast" ? "Electric Bike" : "Motorcycle",
      vehicle_brand: brand,
      vehicle_model: model,
      vehicle_license_plate: `59${pick(["A", "B", "X", "T", "S"])}${between(1, 9)}-${digits(3)}.${digits(2)}`,
      vehicle_year: between(2016, 2025),
      vehicle_registration_image: papers.paper,
      vehicle_registration_status: state(4),
      vehicle_insurance_image: papers.paper,
      vehicle_insurance_expiry: "2027-12-31",
      vehicle_insurance_status: state(5),
      vehicle_photo: papers.bike,
      vehicle_photo_status: state(6),
      criminal_record_image: papers.paper,
      criminal_record_number: digits(8),
      criminal_record_issue_date: "2025-03-12",
      criminal_record_status: state(7),
      createdAt: iso((20 + i * 11) * DAY),
    } satisfies DriverProfile & { createdAt: string };
  });

  const revisions: DriverKycRevision[] = [];
  drivers.forEach((driver, i) => {
    const base = {
      driverProfileId: driver.id,
      submittedBy: driver.user.id,
      reviewSource: "ADMIN",
    };
    if (i % 5 !== 0) {
      revisions.push({
        ...base,
        id: 900 + i,
        revisionNumber: 1,
        baseRevisionId: null,
        lockVersion: 1,
        status: "APPROVED",
        documents: {
          national_id_number: driver.national_id_number,
          vehicle_license_plate: driver.vehicle_license_plate,
        },
        submittedAt: iso((18 + i * 11) * DAY),
        reviewedBy: 4,
        reviewedAt: iso((17 + i * 11) * DAY),
        reason: null,
      });
    }
    if (i % 3 !== 1) return;
    const pending: DriverKycRevision = {
      ...base,
      id: 950 + i,
      revisionNumber: 2,
      baseRevisionId: i % 5 !== 0 ? 900 + i : null,
      lockVersion: 1,
      status: "PENDING",
      documents: [
        { bank_name: "VPBank", bank_account_number: digits(12), bank_account_image: papers.bank },
        { vehicle_license_plate: `59C1-${digits(3)}.${digits(2)}`, vehicle_registration_image: papers.paper },
        { driver_license_image: papers.card, driver_license_expiry: "2036-01-15" },
      ][between(0, 2)] as DriverKycRevision["documents"],
      submittedAt: iso(between(1, 90) * HOUR),
      reviewedBy: null,
      reviewedAt: null,
      reason: null,
    };
    revisions.push(pending);
    (driver.kycRevisionState as NonNullable<DriverProfile["kycRevisionState"]>).pendingRevision = pending;
  });

  const customers = Array.from({ length: 46 }, (_, i): ResCustomerProfileDTO => {
    const user = addUser(400 + i, "CUSTOMER", i % 8 !== 6);
    return {
      id: 601 + i,
      user: {
        id: user.id,
        name: user.name,
        phoneNumber: user.phoneNumber,
        email: user.email,
        isActive: user.isActive,
        avatar: user.avatar,
        address: user.address,
        gender: user.gender,
        age: user.age,
      },
      date_of_birth: `${new Date(now).getFullYear() - user.age}-${String(between(1, 12)).padStart(2, "0")}-${String(between(1, 28)).padStart(2, "0")}`,
      hometown: i % 7 === 3 ? null : `${pick(DISTRICTS)}, ${pick(HOMETOWNS)}`,
      createdAt: user.createdAt,
      updatedAt: user.createdAt,
    };
  });
  // Accounts that have no driver profile yet, to try the onboarding with
  for (let i = 0; i < 8; i++) addUser(700 + i, "DRIVER");

  const vouchers: Voucher[] = (
    [
      ["EATZYNEW", "50% off the first order", DiscountType.PERCENTAGE, 50, 60_000, 40_000, 1, 10_000, 8_450, true, 0],
      [
        "FREESHIP",
        "Free shipping on orders from 100.000đ",
        DiscountType.FREESHIP,
        20_000,
        100_000,
        20_000,
        5,
        50_000,
        32_100,
        true,
        0,
      ],
      [
        "BAGHIEN30",
        "30.000đ off at Cơm Tấm Ba Ghiền",
        DiscountType.FIXED,
        30_000,
        120_000,
        30_000,
        2,
        500,
        122,
        true,
        1,
      ],
      ["TRUANO20", "20% off weekday lunches", DiscountType.PERCENTAGE, 20, 80_000, 35_000, 3, 3_000, 2_210, true, 0],
      ["CUOITUAN", "25.000đ off at the weekend", DiscountType.FIXED, 25_000, 150_000, 25_000, 2, 2_000, 640, true, 4],
      ["TRASUA15", "15% off milk tea", DiscountType.PERCENTAGE, 15, 50_000, 20_000, 4, 1_500, 0, false, 2],
      ["TET2027", "New Year gift of 50.000đ", DiscountType.FIXED, 50_000, 200_000, 50_000, 1, 5_000, 5_000, false, 0],
      ["SHIP0D", "Free shipping at night", DiscountType.FREESHIP, 15_000, 70_000, 15_000, 3, 4_000, 1_873, true, 0],
      [
        "BANMOI10",
        "10% off for returning customers",
        DiscountType.PERCENTAGE,
        10,
        40_000,
        15_000,
        10,
        20_000,
        17_035,
        true,
        0,
      ],
      ["HAISAN40", "40.000đ off a seafood feast", DiscountType.FIXED, 40_000, 250_000, 40_000, 1, 300, 88, true, 2],
      [
        "CHAYRAM",
        "25% off vegetarian food at full moon",
        DiscountType.PERCENTAGE,
        25,
        60_000,
        30_000,
        2,
        800,
        412,
        false,
        1,
      ],
      [
        "DEMKHUYA",
        "20.000đ off orders after 22:00",
        DiscountType.FIXED,
        20_000,
        90_000,
        20_000,
        5,
        2_500,
        1_320,
        true,
        0,
      ],
      [
        "VIP100",
        "100.000đ off for loyal customers",
        DiscountType.FIXED,
        100_000,
        500_000,
        100_000,
        1,
        200,
        47,
        true,
        0,
      ],
      ["COMBO35", "35% off family combos", DiscountType.PERCENTAGE, 35, 180_000, 80_000, 1, 1_000, 734, true, 3],
      ["KHAITRUONG", "30% off to welcome new stores", DiscountType.PERCENTAGE, 30, 50_000, 45_000, 2, 600, 59, true, 1],
      ["SINHNHAT", "Birthday gift of 60.000đ", DiscountType.FIXED, 60_000, 160_000, 60_000, 1, 9_999, 9_120, true, 0],
    ] as const
  ).map(([code, description, discountType, value, min, max, perUser, total, left, active, stores], i) => ({
    id: i + 1,
    code,
    description,
    discountType,
    discountValue: value,
    minOrderValue: min,
    maxDiscountAmount: max,
    usageLimitPerUser: perUser,
    startDate: iso((40 - i) * DAY),
    endDate: iso(-(20 + i * 6) * DAY),
    totalQuantity: total,
    remainingQuantity: left,
    active,
    applyToAll: stores === 0,
    restaurants: restaurants.slice(i, i + stores) as Restaurant[],
    createdAt: iso((41 - i) * DAY),
  }));

  // About a month of orders, more of them lately and none in the future
  const orders: OrderResponse[] = Array.from({ length: 420 }, (_, i) => {
    const ago = Math.pow(i / 420, 1.15) * 30 * DAY + (1 + random()) * 120_000;
    const restaurant = restaurants[Math.floor(Math.pow(random(), 1.6) * restaurants.length)]!;
    const customer = pick(customers);
    const driver = pick(drivers);
    const status =
      i < 14
        ? (["PENDING", "PREPARING", "DRIVER_ASSIGNED", "READY", "PICKED_UP", "ARRIVED"] as const)[i % 6]!
        : i % 13 === 0
          ? "REJECTED"
          : "DELIVERED";
    const hasDriver = !["PENDING", "PREPARING", "REJECTED"].includes(status);
    const orderItems = Array.from({ length: between(1, 3) }, (__, at) => {
      const price = between(5, 24) * 5_000;
      return {
        id: i * 10 + at,
        dish: { id: i * 10 + at, name: `${restaurant.name} - ${DISHES[(i + at) % DISHES.length]}`, price },
        quantity: between(1, 3),
        priceAtPurchase: price,
      };
    });
    const subtotal = orderItems.reduce((sum, item) => sum + item.priceAtPurchase * item.quantity, 0);
    const deliveryFee = between(3, 9) * 5_000;
    const voucher = i % 4 === 0 ? pick(vouchers) : undefined;
    const discountAmount = voucher ? Math.min(voucher.maxDiscountAmount, subtotal * 0.2) : 0;
    const commission = Math.round((subtotal * (restaurant.commissionRate ?? 15)) / 100);
    return {
      id: 24_800 - i,
      customer: { id: customer.id, name: customer.user.name, phoneNumber: customer.user.phoneNumber },
      restaurant: {
        id: restaurant.id,
        name: restaurant.name,
        slug: restaurant.slug,
        address: restaurant.address,
        imageUrl: restaurant.avatarUrl,
      },
      driver: hasDriver
        ? {
            id: driver.id,
            name: driver.user.name,
            phoneNumber: driver.user.phoneNumber,
            avatarUrl: driver.profile_photo,
            vehicleLicensePlate: driver.vehicle_license_plate,
            vehicleDetails: driver.vehicleDetails,
          }
        : undefined,
      vouchers: voucher ? [{ id: voucher.id, code: voucher.code }] : [],
      orderStatus: status,
      deliveryAddress: customer.user.address ?? "TP. Hồ Chí Minh",
      deliveryLatitude: 10.7725,
      deliveryLongitude: 106.698,
      distance: between(8, 74) / 10,
      specialInstructions: i % 9 === 0 ? "Please call before you arrive" : undefined,
      subtotal,
      restaurantCommissionAmount: commission,
      restaurantNetEarning: subtotal - commission,
      deliveryFee,
      driverCommissionAmount: deliveryFee * 0.2,
      driverNetEarning: deliveryFee * 0.8,
      discountAmount,
      totalAmount: subtotal + deliveryFee - discountAmount,
      paymentMethod: pick(["COD", "VNPAY", "WALLET"]),
      paymentStatus: status === "DELIVERED" ? "PAID" : status === "REJECTED" ? "REFUNDED" : "UNPAID",
      createdAt: iso(ago),
      deliveredAt: status === "DELIVERED" ? iso(Math.max(0, ago - 35 * 60_000)) : undefined,
      orderItems,
    };
  });

  // The ledger of the latest orders, oldest first so that every balance follows from the one before
  const balances = new Map<number, number>();
  const transactions: WalletTransactionResponse[] = [];
  const nameOf = new Map(users.map((user) => [user.id, user.name]));
  const post = (
    userId: number,
    type: string,
    amount: number,
    description: string,
    createdAt: string,
    orderId?: number,
    status = "SUCCESS",
  ) => {
    const before = balances.get(userId) ?? between(10, 90) * 100_000;
    const after = status === "SUCCESS" ? before + amount : before;
    balances.set(userId, after);
    transactions.push({
      id: transactions.length + 1,
      wallet: { id: userId + 5_000, user: { id: userId, name: nameOf.get(userId) ?? "" } },
      order: orderId ? { id: orderId } : null,
      amount,
      transactionType: type,
      description,
      status,
      balanceAfter: after,
      createdAt,
      transactionDate: createdAt,
    });
  };
  for (const order of orders.slice(14, 130).reverse()) {
    const at = order.deliveredAt ?? order.createdAt;
    const owner = restaurants.find((r) => r.id === order.restaurant.id)!.owner;
    const customer = customers.find((c) => c.id === order.customer.id)!.user;
    if (order.orderStatus !== "DELIVERED") {
      post(customer.id, "REFUND", order.totalAmount, `Refund of order #${order.id}`, at, order.id);
      continue;
    }
    if (order.paymentMethod !== "COD") {
      post(customer.id, "PAYMENT", -order.totalAmount, `Payment of order #${order.id}`, at, order.id);
    }
    post(owner.id, "RESTAURANT_EARNING", order.restaurantNetEarning!, `Earnings of order #${order.id}`, at, order.id);
    const driver = drivers.find((d) => d.id === order.driver?.id);
    if (driver) {
      const type = order.paymentMethod === "COD" ? "COD_RECEIVED" : "DELIVERY_EARNING";
      post(driver.user.id, type, order.driverNetEarning!, `Delivery of order #${order.id}`, at, order.id);
    }
    if (order.id % 5 === 0) {
      const state = order.id % 25 === 0 ? "PENDING" : order.id % 35 === 0 ? "FAILED" : "SUCCESS";
      post(owner.id, "WITHDRAWAL", -between(4, 30) * 50_000, "Withdrawal to the bank", at, undefined, state);
    }
    if (order.id % 7 === 0) {
      post(customer.id, "DEPOSIT_VNPAY", between(2, 20) * 50_000, "Wallet top-up through VNPay", at);
    }
  }

  const configs = CONFIGS.map(([configKey, configValue, description], i): SystemParameter => ({
    id: i + 1,
    configKey,
    configValue,
    description,
    updatedAt: iso((i + 1) * 3 * DAY),
    lastUpdatedBy: { id: 4, name: "Trần Super Admin", email: "superadmin@eatzy.vn" },
  }));

  const admins = ADMINS.map(([name, email, areas, isActive = true], i): AdminAccount => ({
    id: 4 + i,
    name,
    email,
    phoneNumber: `09345678${90 + i}`,
    password: SAMPLE_PASSWORD,
    isMain: areas === "ALL",
    areas: areas === "ALL" ? [] : areas,
    isActive,
    createdAt: iso((300 - i * 45) * DAY),
  }));

  // Some booked by themselves, some with another amount, and some that nobody knows
  const transfers = Array.from({ length: 34 }, (_, i): IncomingTransfer => {
    const order = orders[20 + i * 3]!;
    const code = `EATZY${String(4_829_103 + i * 7_919).padStart(10, "0")}`;
    const kind = i % 7 === 1 ? "UNMATCHED" : i % 6 === 2 ? "NEEDS_REVIEW" : "MATCHED";
    const isTopUp = kind !== "UNMATCHED" && i % 4 === 0;
    const price = isTopUp ? 200_000 : order.totalAmount;
    const isKnown = kind !== "UNMATCHED";
    const time = iso((i + 1) * 5 * HOUR);
    return {
      id: 900 - i,
      amount: kind === "NEEDS_REVIEW" ? price - 10_000 : kind === "UNMATCHED" ? 50_000 + i * 15_000 : price,
      content: isKnown ? `${code} chuyen tien` : i % 2 ? "NGUYEN VAN AN chuyen tien an trua" : null,
      paymentCode: isKnown ? code : null,
      referenceCode: `FT26${365 - Math.floor(i / 5)}${100_000 + i * 317}`,
      orderId: isKnown && !isTopUp ? order.id : null,
      topUpId: isTopUp ? 300 + i : null,
      status: kind,
      note:
        kind === "MATCHED"
          ? null
          : kind === "UNMATCHED"
            ? "Nothing waits for this code"
            : `The ${isTopUp ? "top-up is of" : "order costs"} ${price} VND`,
      transferredAt: time,
      receivedAt: time,
      resolvedAt: null,
    };
  });

  return {
    admins,
    users,
    restaurants,
    drivers,
    revisions,
    customers,
    orders,
    transactions,
    vouchers,
    configs,
    foodTypes: FOOD_TYPES.map((type) => ({ ...type })),
    transfers,
  };
}
