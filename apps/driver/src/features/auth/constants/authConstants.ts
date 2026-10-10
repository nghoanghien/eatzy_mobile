export type DriverAuthTab = "login" | "forgot";

export const HERO_IMAGES: Record<DriverAuthTab, string> = {
  login:
    "https://images.unsplash.com/photo-1616401784845-180882ba9ba8?q=80&w=1080&auto=format&fit=crop",
  forgot:
    "https://images.unsplash.com/photo-1558981403-c5f9899a28bc?q=80&w=1080&auto=format&fit=crop",
};

export const DEMO_CREDENTIALS = {
  driver: {
    email: "driver@eatzy.vn",
    password: "eatzy123",
  },
  demoOtp: "123456",
};
