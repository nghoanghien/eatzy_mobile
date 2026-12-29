import type {
  Decoder,
  HttpRequest,
  HttpResponse,
  Transport,
} from "@repo/types/restaurant-contract/contracts";
import {
  cancelled,
  httpError,
  invalidResponse,
  isRecord,
  RestaurantApiError,
} from "@repo/types/restaurant-contract/errors";

export { buildUrl } from "@repo/types/restaurant-contract/http";
import { buildUrl } from "@repo/types/restaurant-contract/http";

export function unwrap<T>(
  response: HttpResponse,
  decode: Decoder<T>,
  isPlain = false,
): T {
  if (response.status < 200 || response.status >= 300)
    throw httpError(response.status, response.body);
  if (response.status === 204) {
    if (response.body !== undefined) invalidResponse();
    return decode(undefined);
  }
  if (isPlain) return decoded(response.body, decode);
  const envelope = response.body;
  if (
    !isRecord(envelope) ||
    envelope.statusCode !== response.status ||
    !(
      envelope.error === undefined ||
      envelope.error === null ||
      typeof envelope.error === "string"
    ) ||
    !(
      envelope.message === undefined ||
      typeof envelope.message === "string" ||
      (Array.isArray(envelope.message) &&
        envelope.message.every((item) => typeof item === "string"))
    )
  )
    invalidResponse();
  return decoded(envelope.data, decode);
}

/** The checks of a contract throw their own error, which says nothing to the user. */
function decoded<T>(body: unknown, decode: Decoder<T>): T {
  try {
    return decode(body);
  } catch (error) {
    if (error instanceof RestaurantApiError) throw error;
    invalidResponse();
  }
}

function formOf(body: unknown): FormData {
  const form = new FormData();
  if (isRecord(body))
    for (const [key, value] of Object.entries(body))
      form.append(key, value as string | Blob);
  return form;
}

const REFRESH_PATH = "/api/v1/auth/refresh";
/** The server changes the refresh cookie before it answers: whoever gives up on the answer has lost the session. */
const REFRESH_TIMEOUT_MS = 60_000;

export function createFetchTransport(
  baseUrl: string,
  fetcher: typeof fetch = fetch,
  timeoutMs = 15000,
): Transport {
  if (!/^https?:\/\//.test(baseUrl) || /[?#]/.test(baseUrl)) {
    throw new RestaurantApiError(
      "The address of the server is not set.",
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
      }, Math.max(timeoutMs, request.timeoutMs ?? 0, request.path === REFRESH_PATH ? REFRESH_TIMEOUT_MS : 0));
      try {
        const response = await fetcher(buildUrl(baseUrl, request), {
          method: request.method,
          headers: {
            Accept: "application/json",
            // Each app has a refresh cookie of its own
            "X-Eatzy-App": "restaurant",
            // The boundary of a form is only known to the network layer
            ...(request.isForm ? {} : { "Content-Type": "application/json" }),
            ...request.headers,
          },
          credentials: "include",
          body: request.isForm
            ? formOf(request.body)
            : request.body === undefined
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
            "The server took too long to answer.",
            0,
            "ETIMEDOUT",
          );
        if (error instanceof RestaurantApiError) throw error;
        throw new RestaurantApiError(
          "Could not reach the server.",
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
