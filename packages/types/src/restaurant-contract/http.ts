import type { HttpRequest } from "./contracts";
import { RestaurantApiError } from "./errors";
export function buildUrl(baseUrl: string, request: HttpRequest): string {
  if (
    !request.path.startsWith("/api/v1/") ||
    request.path.includes("?") ||
    request.path.includes("#")
  ) {
    throw new RestaurantApiError("The address of this request is not valid.", 400);
  }
  const query = Object.entries(request.query ?? {})
    .filter(
      (entry): entry is [string, string | number] => entry[1] !== undefined,
    )
    .map(
      ([key, value]) =>
        `${encodeURIComponent(key)}=${encodeURIComponent(value)}`,
    )
    .join("&");
  return `${baseUrl.replace(/\/$/, "")}${request.path}${query ? `?${query}` : ""}`;
}
