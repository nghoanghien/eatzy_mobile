/**
 * Application Roles for route permission guarding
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
 * Public routes accessible without authentication
 */
export const PUBLIC_ROUTES = [
  "/login",
  "/register",
  "/forgot-password",
  "/reset-password",
  "/otp",
  "/onboarding",
] as const;

/**
 * Check if a path is considered a public route
 */
export function isPublicRoute(path: string): boolean {
  const normalized = path.replace(/^\/\(public\)/, "").replace(/^\//, "/");
  return PUBLIC_ROUTES.some((route) => normalized.startsWith(route) || normalized === "/");
}

/**
 * Check if a path requires authentication
 */
export function isProtectedRoute(path: string): boolean {
  return !isPublicRoute(path);
}

/**
 * Default initial landing route per application role
 */
export const DEFAULT_ROLE_LANDING_ROUTES: Record<string, string> = {
  [APP_ROLES.CUSTOMER]: "/(protected)/home",
  [APP_ROLES.DRIVER]: "/(protected)/home",
  [APP_ROLES.RESTAURANT]: "/(protected)/orders",
  [APP_ROLES.SUPER_ADMIN]: "/(protected)/dashboard",
  [APP_ROLES.ADMIN]: "/(protected)/dashboard",
};

/**
 * Get default home/landing route for a user's role
 */
export function getDefaultRouteForRole(role?: string | null): string {
  if (!role) return "/(public)/login";
  return DEFAULT_ROLE_LANDING_ROUTES[role] || "/(protected)/home";
}

/**
 * Route access policy mapping
 */
export const ROLE_ROUTE_PERMISSIONS: Record<string, string[]> = {
  [APP_ROLES.CUSTOMER]: [
    "/home",
    "/restaurants",
    "/orders",
    "/order-history",
    "/booking",
    "/favorites",
    "/messages",
    "/profile",
    "/checkout",
    "/cart",
    "/search",
    "/wallet",
  ],
  [APP_ROLES.DRIVER]: [
    "/home",
    "/history",
    "/wallet",
    "/messages",
    "/profile",
    "/settings",
    "/orders",
    "/pending-review",
  ],
  [APP_ROLES.RESTAURANT]: [
    "/orders",
    "/menu",
    "/store",
    "/history",
    "/finances",
    "/wallet",
    "/reports",
    "/reviews",
    "/promotions",
    "/profile",
  ],
  [APP_ROLES.SUPER_ADMIN]: [
    "/dashboard",
    "/restaurants",
    "/drivers",
    "/finance",
    "/system-config",
    "/promotions",
    "/reports",
    "/profile",
  ],
  [APP_ROLES.ADMIN]: [
    "/dashboard",
    "/restaurants",
    "/drivers",
    "/finance",
    "/system-config",
    "/promotions",
    "/reports",
    "/profile",
  ],
};

/**
 * Check if a specific role is allowed to navigate to a target path
 */
export function canAccessRoute(role: string | null | undefined, path: string): boolean {
  if (isPublicRoute(path)) return true;
  if (!role) return false;

  const allowedPrefixes = ROLE_ROUTE_PERMISSIONS[role];
  if (!allowedPrefixes) return false;

  const cleanPath = path
    .replace(/^\/\(protected\)/, "")
    .replace(/^\/\(normal\)/, "")
    .replace(/\/$/, "");

  // Root protected path always allowed for authenticated user
  if (cleanPath === "" || cleanPath === "/") return true;

  return allowedPrefixes.some((prefix) => cleanPath.startsWith(prefix));
}
