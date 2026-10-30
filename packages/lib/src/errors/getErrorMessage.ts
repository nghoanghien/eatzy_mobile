/**
 * Standard HTTP Status Code to Vietnamese user-friendly message mapping
 */
export const HTTP_STATUS_MESSAGES: Record<number, string> = {
  400: "Yêu cầu không hợp lệ. Vui lòng kiểm tra lại thông tin.",
  401: "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.",
  403: "Bạn không có quyền thực hiện thao tác này.",
  404: "Không tìm thấy dữ liệu yêu cầu.",
  408: "Yêu cầu đã hết thời gian phản hồi.",
  409: "Dữ liệu bị trùng lặp hoặc xung đột trạng thái.",
  422: "Dữ liệu gửi lên không đúng định dạng quy định.",
  429: "Bạn đang thao tác quá nhanh. Vui lòng thử lại sau giây lát.",
  500: "Hệ thống máy chủ gặp sự cố. Đội ngũ kỹ thuật đang xử lý.",
  502: "Cổng kết nối máy chủ tạm thời gián đoạn. Vui lòng thử lại sau.",
  503: "Hệ thống đang bảo trì. Vui lòng quay lại sau ít phút.",
  504: "Cổng kết nối máy chủ quá thời gian chờ (Gateway Timeout).",
};

/**
 * Common backend business error codes to Vietnamese messages
 */
export const BUSINESS_ERROR_CODES: Record<string, string> = {
  INVALID_CREDENTIALS: "Tài khoản hoặc mật khẩu không chính xác.",
  USER_NOT_FOUND: "Tài khoản không tồn tại trong hệ thống.",
  USER_BLOCKED: "Tài khoản đã bị tạm khóa. Vui lòng liên hệ hỗ trợ.",
  ORDER_NOT_FOUND: "Không tìm thấy thông tin đơn hàng.",
  ORDER_ALREADY_ACCEPTED: "Đơn hàng đã được tài xế khác tiếp nhận.",
  ORDER_CANCELLED: "Đơn hàng đã bị hủy trước đó.",
  VOUCHER_EXPIRED: "Mã giảm giá đã hết hạn sử dụng.",
  VOUCHER_USAGE_LIMIT: "Mã giảm giá đã đạt giới hạn lượt dùng.",
  INSUFFICIENT_BALANCE: "Số dư trong ví không đủ để thực hiện thanh toán.",
  TOKEN_EXPIRED: "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.",
  NETWORK_ERROR: "Không có kết nối mạng. Vui lòng kiểm tra lại Wi-Fi/4G.",
  REQUEST_TIMEOUT: "Kết nối quá thời gian chờ. Vui lòng thử lại sau.",
};

/**
 * Pure function: converts Axios / Backend / Network / Timeout errors into clean, user-friendly Vietnamese messages.
 * Does not throw, guarantees a non-empty human-readable string.
 */
export function getErrorMessage(error: unknown, fallbackMessage = "Đã có lỗi xảy ra. Vui lòng thử lại sau."): string {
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
      return "Yêu cầu đã bị hủy.";
    }

    // 2.2 Network offline error
    if (
      err.code === "ERR_NETWORK" ||
      err.message === "Network Error" ||
      (typeof err.message === "string" && err.message.toLowerCase().includes("offline"))
    ) {
      return "Không có kết nối mạng. Vui lòng kiểm tra lại kết nối Internet.";
    }

    // 2.3 Timeout error
    if (
      err.code === "ECONNABORTED" ||
      err.code === "ETIMEDOUT" ||
      (typeof err.message === "string" && err.message.toLowerCase().includes("timeout"))
    ) {
      return "Kết nối máy chủ quá thời gian chờ. Vui lòng thử lại sau.";
    }

    // 2.4 Business error code check (direct or inside response)
    const directCode = typeof err.code === "string" ? err.code : undefined;
    if (directCode && BUSINESS_ERROR_CODES[directCode]) {
      return BUSINESS_ERROR_CODES[directCode]!;
    }

    // 2.5 Backend response payload in AxiosError (err.response.data) or direct backend response (err)
    const data = err.response?.data ?? (err.statusCode || err.data ? err : null);
    const statusCode: number | undefined = err.response?.status ?? err.statusCode ?? err.status;

    if (data && typeof data === "object") {
      // Check business error code inside data
      if (typeof data.code === "string" && BUSINESS_ERROR_CODES[data.code]) {
        return BUSINESS_ERROR_CODES[data.code]!;
      }

      // Check validation array message (e.g. class-validator: ["email must be valid", ...])
      if (Array.isArray(data.message) && data.message.length > 0) {
        return data.message.filter((m: unknown) => typeof m === "string").join(". ");
      }

      // Check single message string
      if (typeof data.message === "string" && data.message.trim().length > 0) {
        const msg = data.message.trim();
        if (BUSINESS_ERROR_CODES[msg]) {
          return BUSINESS_ERROR_CODES[msg]!;
        }
        return msg;
      }

      // Check error field
      if (typeof data.error === "string" && data.error.trim().length > 0) {
        const errField = data.error.trim();
        if (BUSINESS_ERROR_CODES[errField]) {
          return BUSINESS_ERROR_CODES[errField]!;
        }
        return errField;
      }
    }

    // 2.5 Status code mapping fallback
    if (statusCode && HTTP_STATUS_MESSAGES[statusCode]) {
      return HTTP_STATUS_MESSAGES[statusCode]!;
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
