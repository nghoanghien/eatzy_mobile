const WORDS = {
  status: {
    400: "The request is not valid. Please check what you entered.",
    401: "Your session has expired. Please log in again.",
    403: "You are not allowed to do this.",
    404: "The requested data was not found.",
    408: "The request took too long.",
    409: "The data is a duplicate or was changed in the meantime.",
    422: "The data does not have the right format.",
    429: "You are going too fast. Please try again in a moment.",
    500: "Something went wrong on the server. We are working on it.",
    502: "The server is unavailable for a moment. Please try again later.",
    503: "The system is under maintenance. Please come back in a few minutes.",
    504: "The server took too long to answer.",
  } as Record<number, string>,
  code: {
    INVALID_CREDENTIALS: "The email or the password is wrong.",
    USER_NOT_FOUND: "This account does not exist.",
    USER_BLOCKED: "This account is locked. Please contact support.",
    ORDER_NOT_FOUND: "The order was not found.",
    ORDER_ALREADY_ACCEPTED: "Another driver has already taken this order.",
    ORDER_CANCELLED: "The order was already cancelled.",
    VOUCHER_EXPIRED: "The voucher has expired.",
    VOUCHER_USAGE_LIMIT: "The voucher has been used up.",
    INSUFFICIENT_BALANCE: "The wallet balance is not enough.",
    TOKEN_EXPIRED: "Your session has expired. Please log in again.",
    NETWORK_ERROR: "No connection. Please check your Wi-Fi or mobile data.",
    REQUEST_TIMEOUT: "The connection timed out. Please try again later.",
  } as Record<string, string>,
  unknown: "Something went wrong. Please try again later.",
  cancelled: "The request was cancelled.",
  offline: "No connection. Please check your internet.",
  timeout: "The server took too long to answer. Please try again later.",
};

/** What an HTTP status means, when the server says nothing about it. */
export const HTTP_STATUS_MESSAGES = WORDS.status;
/** The error codes of the server. */
export const BUSINESS_ERROR_CODES = WORDS.code;

/**
 * Converts Axios / Backend / Network / Timeout errors into clean, user-friendly messages.
 * Does not throw, guarantees a non-empty human-readable string.
 */
export function getErrorMessage(error: unknown, fallbackMessage = WORDS.unknown): string {
  if (!error) {
    return fallbackMessage;
  }

  // 1. Direct string error
  if (typeof error === "string") {
    const trimmed = error.trim();
    return trimmed.length > 0 ? trimmed : fallbackMessage;
  }

  // 2. Object inspection
  if (typeof error === "object") {
    const err = error as Record<string, any>;

    // 2.1 Canceled request
    if (err.name === "CanceledError" || err.code === "ERR_CANCELED") {
      return WORDS.cancelled;
    }

    // 2.2 Network offline error
    if (
      err.code === "ERR_NETWORK" ||
      err.message === "Network Error" ||
      (typeof err.message === "string" && err.message.toLowerCase().includes("offline"))
    ) {
      return WORDS.offline;
    }

    // 2.3 Timeout error
    if (
      err.code === "ECONNABORTED" ||
      err.code === "ETIMEDOUT" ||
      (typeof err.message === "string" && err.message.toLowerCase().includes("timeout"))
    ) {
      return WORDS.timeout;
    }

    // 2.4 Business error code check (direct or inside response)
    const directCode = typeof err.code === "string" ? err.code : undefined;
    if (directCode && WORDS.code[directCode]) {
      return WORDS.code[directCode]!;
    }

    // 2.5 Backend response payload in AxiosError (err.response.data) or direct backend response (err)
    const data = err.response?.data ?? (err.statusCode || err.data ? err : null);
    const statusCode: number | undefined = err.response?.status ?? err.statusCode ?? err.status;

    if (data && typeof data === "object") {
      // Check business error code inside data
      if (typeof data.code === "string" && WORDS.code[data.code]) {
        return WORDS.code[data.code]!;
      }

      // Check validation array message (e.g. class-validator: ["email must be valid", ...])
      if (Array.isArray(data.message) && data.message.length > 0) {
        return data.message.filter((m: unknown) => typeof m === "string").join(". ");
      }

      // Check single message string
      if (typeof data.message === "string" && data.message.trim().length > 0) {
        const msg = data.message.trim();
        if (WORDS.code[msg]) {
          return WORDS.code[msg]!;
        }
        return msg;
      }

      // Check error field
      if (typeof data.error === "string" && data.error.trim().length > 0) {
        const errField = data.error.trim();
        if (WORDS.code[errField]) {
          return WORDS.code[errField]!;
        }
        return errField;
      }
    }

    // 2.5 Status code mapping fallback
    if (statusCode && WORDS.status[statusCode]) {
      return WORDS.status[statusCode]!;
    }

    // 2.6 Standard Error instance
    if (typeof err.message === "string" && err.message.trim().length > 0) {
      const msg = err.message.trim();
      // Filter out raw runtime stack/technical noises if any
      if (!msg.includes("at ") && !msg.startsWith("Cannot read property")) {
        return msg;
      }
    }
  }

  return fallbackMessage;
}
