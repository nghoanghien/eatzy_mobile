import { z } from "zod";

/**
 * Mobile Environment Variables Schema (EXPO_PUBLIC_*)
 */
export const envSchema = z.object({
  EXPO_PUBLIC_API_URL: z.string().url().default("https://eatzy-be.hoanduong.net"),
  EXPO_PUBLIC_WS_URL: z.string().url().default("wss://eatzy-be.hoanduong.net"),
  EXPO_PUBLIC_ENABLE_MOCK: z
    .string()
    .optional()
    .transform((val) => val === "true" || val === "1"),
  EXPO_PUBLIC_APP_ROLE: z
    .enum(["customer", "driver", "restaurant", "super-admin"])
    .default("customer"),
  EXPO_PUBLIC_MAPBOX_PUBLIC_TOKEN: z.string().optional().default(""),
});

export type EnvConfig = z.infer<typeof envSchema>;

/**
 * Validate and read environment variables safely
 */
export function getEnv(): EnvConfig {
  const raw = {
    EXPO_PUBLIC_API_URL: process.env.EXPO_PUBLIC_API_URL || "https://eatzy-be.hoanduong.net",
    EXPO_PUBLIC_WS_URL: process.env.EXPO_PUBLIC_WS_URL || "wss://eatzy-be.hoanduong.net",
    EXPO_PUBLIC_ENABLE_MOCK: process.env.EXPO_PUBLIC_ENABLE_MOCK ?? "true",
    EXPO_PUBLIC_APP_ROLE: process.env.EXPO_PUBLIC_APP_ROLE || "customer",
    EXPO_PUBLIC_MAPBOX_PUBLIC_TOKEN: process.env.EXPO_PUBLIC_MAPBOX_PUBLIC_TOKEN || "",
  };

  const parsed = envSchema.safeParse(raw);
  if (!parsed.success) {
    console.warn("Invalid environment variables:", parsed.error.format());
    return raw as unknown as EnvConfig;
  }
  return parsed.data;
}

/**
 * Realtime & WebSocket Endpoints
 */
export const WS_CONFIG = {
  // Spring Boot STOMP endpoint with SockJS
  SOCKJS_PATH: "/ws",
  // Spring Boot raw WebSocket transport under SockJS
  NATIVE_WS_PATH: "/ws/websocket",
  // Standalone native STOMP endpoint (if added on backend)
  STANDALONE_NATIVE_PATH: "/api/v1/ws-native",
  // Heartbeat & reconnect
  HEARTBEAT_INCOMING_MS: 10000,
  HEARTBEAT_OUTGOING_MS: 10000,
  RECONNECT_DELAY_MS: 3000,
} as const;

/**
 * Mapbox Styles & Assets
 */
export const MAPBOX_CONFIG = {
  STYLES: {
    DARK: "mapbox://styles/mapbox/dark-v11",
    LIGHT: "mapbox://styles/mapbox/light-v11",
    STREETS: "mapbox://styles/mapbox/streets-v12",
    NAVIGATION_NIGHT: "mapbox://styles/mapbox/navigation-night-v1",
  },
  DEFAULT_ZOOM: 14,
} as const;

/**
 * Geographical Coordinates (Vietnam key cities)
 */
export const VIETNAM_COORDINATES = {
  HO_CHI_MINH: {
    latitude: 10.7769,
    longitude: 106.7009,
    latitudeDelta: 0.05,
    longitudeDelta: 0.05,
    name: "TP. Hồ Chí Minh",
  },
  HA_NOI: {
    latitude: 21.0285,
    longitude: 105.8544,
    latitudeDelta: 0.05,
    longitudeDelta: 0.05,
    name: "Hà Nội",
  },
  DA_NANG: {
    latitude: 16.0544,
    longitude: 108.2022,
    latitudeDelta: 0.05,
    longitudeDelta: 0.05,
    name: "Đà Nẵng",
  },
} as const;

/**
 * Application Roles
 */
export const APP_ROLES = {
  CUSTOMER: "ROLE_CUSTOMER",
  DRIVER: "ROLE_DRIVER",
  RESTAURANT: "ROLE_RESTAURANT",
  SUPER_ADMIN: "ROLE_SUPER_ADMIN",
  ADMIN: "ROLE_ADMIN",
} as const;

export type AppRole = (typeof APP_ROLES)[keyof typeof APP_ROLES];

/**
 * App Ports & Identifiers
 */
export const APP_METADATA = {
  customer: {
    name: "Eatzy Customer",
    slug: "eatzy-customer",
    port: 8081,
    scheme: "eatzy",
    bundleId: "com.eatzy.customer",
    role: APP_ROLES.CUSTOMER,
  },
  driver: {
    name: "Eatzy Driver",
    slug: "eatzy-driver",
    port: 8082,
    scheme: "eatzy-driver",
    bundleId: "com.eatzy.driver",
    role: APP_ROLES.DRIVER,
  },
  restaurant: {
    name: "Eatzy Restaurant",
    slug: "eatzy-restaurant",
    port: 8083,
    scheme: "eatzy-restaurant",
    bundleId: "com.eatzy.restaurant",
    role: APP_ROLES.RESTAURANT,
  },
  superAdmin: {
    name: "Eatzy Admin",
    slug: "eatzy-admin",
    port: 8084,
    scheme: "eatzy-admin",
    bundleId: "com.eatzy.admin",
    role: APP_ROLES.SUPER_ADMIN,
  },
} as const;
