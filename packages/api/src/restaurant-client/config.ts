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
      "EXPO_PUBLIC_ENABLE_MOCK không hợp lệ.",
      0,
      "CONFIG_ERROR",
    );
  }
  const isMock =
    mockValue === undefined ? isDev : mockValue === "true" || mockValue === "1";
  if (!isMock && !apiUrl)
    throw new RestaurantApiError(
      "Chưa cấu hình EXPO_PUBLIC_API_URL.",
      0,
      "CONFIG_ERROR",
    );
  return { isMock, apiUrl };
}
