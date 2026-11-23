import { RestaurantApiError } from "@repo/types/restaurant-contract/errors";

export function readRestaurantConfig(
  mockValue: string | undefined,
  apiUrl: string | undefined,
  isDev: boolean,
) {
  if (
    mockValue !== undefined &&
    !["true", "false", "1", "0"].includes(mockValue)
  ) {
    throw new RestaurantApiError(
      "EXPO_PUBLIC_ENABLE_MOCK is not valid.",
      0,
      "CONFIG_ERROR",
    );
  }
  const isMock =
    mockValue === undefined ? isDev : mockValue === "true" || mockValue === "1";
  if (!isMock && !apiUrl)
    throw new RestaurantApiError(
      "EXPO_PUBLIC_API_URL is not set.",
      0,
      "CONFIG_ERROR",
    );
  return { isMock, apiUrl };
}
