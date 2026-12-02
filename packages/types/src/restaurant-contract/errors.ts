export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export class RestaurantApiError extends Error {
  readonly response: { status: number; data: { message: string } };

  constructor(
    message: string,
    readonly status = 0,
    readonly code = "HTTP_ERROR",
  ) {
    super(message);
    this.name =
      code === "ERR_CANCELED" ? "CanceledError" : "RestaurantApiError";
    this.response = { status, data: { message } };
  }
}

export function cancelled(): RestaurantApiError {
  return new RestaurantApiError(
    "This request belongs to an older session.",
    0,
    "ERR_CANCELED",
  );
}

export function invalidResponse(): never {
  throw new RestaurantApiError(
    "The server sent an unexpected answer.",
    0,
    "INVALID_RESPONSE",
  );
}

export function httpError(status: number, body: unknown): RestaurantApiError {
  // The advisor names it `detail`
  const message = isRecord(body) ? (body.message ?? body.detail) : undefined;
  const text =
    typeof message === "string"
      ? message.trim()
      : Array.isArray(message)
        ? message
            .filter((item): item is string => typeof item === "string")
            .join(". ")
        : "";
  return new RestaurantApiError(
    text || `The request failed (HTTP ${status}).`,
    status,
  );
}
