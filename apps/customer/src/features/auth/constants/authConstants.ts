export type AuthTab = "login" | "register" | "forgot";

export const HERO_IMAGES: Record<AuthTab, string> = {
  login:
    "https://images.unsplash.com/photo-1504674900247-0877df9cc836?q=80&w=1080&auto=format&fit=crop",
  register:
    "https://images.unsplash.com/photo-1490645935967-10de6ba17061?q=80&w=1080&auto=format&fit=crop",
  forgot:
    "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?q=80&w=1080&auto=format&fit=crop",
};

export const DEMO_CREDENTIALS = {
  customer: {
    email: "customer@eatzy.vn",
    password: "eatzy123",
  },
  demoOtp: "123456",
};
