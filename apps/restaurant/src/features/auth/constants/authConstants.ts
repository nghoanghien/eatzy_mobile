export type RestaurantAuthTab = "login" | "forgot";

export const HERO_IMAGES: Record<RestaurantAuthTab, string> = {
  login:
    "https://images.unsplash.com/photo-1556910103-1c02745aae4d?q=80&w=1080&auto=format&fit=crop",
  forgot:
    "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?q=80&w=1080&auto=format&fit=crop",
};

export const DEMO_CREDENTIALS = {
  restaurant: {
    email: "restaurant@eatzy.vn",
    password: "eatzy123",
  },
  demoOtp: "123456",
};
