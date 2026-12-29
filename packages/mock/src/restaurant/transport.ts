import type {
  HttpRequest,
  HttpResponse,
  Transport,
} from "@repo/types/restaurant-contract/contracts";
import {
  cancelled,
  RestaurantApiError,
} from "@repo/types/restaurant-contract/errors";
import { RestaurantMockServer } from "./server";

function delay(ms: number, signal?: AbortSignal): Promise<void> {
  if (signal?.aborted) return Promise.reject(cancelled());
  if (ms === 0) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const abort = () => {
      clearTimeout(timer);
      signal?.removeEventListener("abort", abort);
      reject(cancelled());
    };
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", abort);
      resolve();
    }, ms);
    signal?.addEventListener("abort", abort, { once: true });
  });
}

export function createMockTransport(
  server: RestaurantMockServer,
  latencyMs = 0,
): Transport {
  let cookie: string | undefined;
  let generation = 0;
  return {
    clearCredentials() {
      cookie = undefined;
      generation++;
    },
    async send(request: HttpRequest): Promise<HttpResponse> {
      const requestGeneration = generation;
      const cookieAtDispatch = cookie;
      const fault = server.takeFault(request);
      await delay(fault?.latencyMs ?? latencyMs, request.signal);
      if (request.signal?.aborted || generation !== requestGeneration)
        throw cancelled();
      let response =
        fault?.response ??
        (fault?.status !== undefined
          ? server.reply(fault.status, null, fault.message ?? "Simulated error.")
          : server.handle({
              ...request,
              headers: {
                ...request.headers,
                ...(cookieAtDispatch ? { Cookie: cookieAtDispatch } : {}),
              },
            }));
      if (fault?.timeoutAfterCommit)
        throw new RestaurantApiError(
          "The connection timed out after the work was done.",
          0,
          "ETIMEDOUT",
        );
      if (request.signal?.aborted || generation !== requestGeneration)
        throw cancelled();
      const setCookie = response.headers["set-cookie"];
      if (setCookie) cookie = setCookie.split(";")[0];
      // Clone every response. UI/mapper mutation must never change server state.
      const body: unknown =
        response.body === undefined
          ? undefined
          : JSON.parse(JSON.stringify(response.body));
      response = {
        status: response.status,
        headers: { ...response.headers },
        ...(response.body === undefined ? {} : { body }),
      };
      return response;
    },
  };
}
