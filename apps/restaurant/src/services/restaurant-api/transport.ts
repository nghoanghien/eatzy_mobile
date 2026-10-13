import type {
  Decoder,
  HttpRequest,
  HttpResponse,
  Transport,
} from "./contracts";
import {
  cancelled,
  httpError,
  invalidResponse,
  isRecord,
  RestaurantApiError,
} from "./errors";

export function buildUrl(baseUrl: string, request: HttpRequest): string {
  if (
    !request.path.startsWith("/api/v1/") ||
    request.path.includes("?") ||
    request.path.includes("#")
  ) {
    throw new RestaurantApiError("Đường dẫn API không hợp lệ.", 400);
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

export function unwrap<T>(response: HttpResponse, decode: Decoder<T>): T {
  if (response.status < 200 || response.status >= 300)
    throw httpError(response.status, response.body);
  if (response.status === 204) {
    if (response.body !== undefined) invalidResponse();
    return decode(undefined);
  }
  const envelope = response.body;
  if (
    !isRecord(envelope) ||
    envelope.statusCode !== response.status ||
    !Object.prototype.hasOwnProperty.call(envelope, "data") ||
    !(envelope.error === null || typeof envelope.error === "string") ||
    !(
      typeof envelope.message === "string" ||
      (Array.isArray(envelope.message) &&
        envelope.message.every((item) => typeof item === "string"))
    )
  )
    invalidResponse();
  return decode(envelope.data);
}

export function createFetchTransport(
  baseUrl: string,
  fetcher: typeof fetch = fetch,
  timeoutMs = 15000,
): Transport {
  if (!/^https?:\/\//.test(baseUrl) || /[?#]/.test(baseUrl)) {
    throw new RestaurantApiError(
      "Chưa cấu hình địa chỉ Gateway hợp lệ.",
      0,
      "CONFIG_ERROR",
    );
  }
  return {
    async send(request) {
      const controller = new AbortController();
      let timedOut = false;
      const abort = () => controller.abort();
      if (request.signal?.aborted) throw cancelled();
      request.signal?.addEventListener("abort", abort, { once: true });
      const timer = setTimeout(() => {
        timedOut = true;
        controller.abort();
      }, timeoutMs);
      try {
        const response = await fetcher(buildUrl(baseUrl, request), {
          method: request.method,
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
            ...request.headers,
          },
          credentials: "include",
          body:
            request.body === undefined
              ? undefined
              : JSON.stringify(request.body),
          signal: controller.signal,
        });
        const headers: Record<string, string> = {};
        response.headers.forEach((value: string, key: string) => {
          headers[key] = value;
        });
        if (response.status === 204) return { status: 204, headers };
        const text = await response.text();
        let body: unknown;
        try {
          body = JSON.parse(text);
        } catch {
          if (!response.ok) throw httpError(response.status, undefined);
          invalidResponse();
        }
        return { status: response.status, headers, body };
      } catch (error) {
        if (request.signal?.aborted) throw cancelled();
        if (timedOut)
          throw new RestaurantApiError(
            "Kết nối quá thời gian chờ.",
            0,
            "ETIMEDOUT",
          );
        if (error instanceof RestaurantApiError) throw error;
        throw new RestaurantApiError(
          "Không thể kết nối máy chủ.",
          0,
          "ERR_NETWORK",
        );
      } finally {
        clearTimeout(timer);
        request.signal?.removeEventListener("abort", abort);
      }
    },
  };
}
