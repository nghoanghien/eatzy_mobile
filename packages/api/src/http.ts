import axios, { AxiosError, type AxiosResponse, type InternalAxiosRequestConfig } from "axios";
import { getEnv } from "@repo/config";
import { getCurrentAppRole, handleMockRequest } from "./mockAdapter";

// ======= Access token: only ever in memory =======
let accessToken: string | null = null;
let receivedAt = 0;
/** Goes up with every login and logout, so that an answer for the account before never reaches the next one. */
let generation = 0;
const accessTokenListeners = new Set<() => void>();
const sessionEndListeners = new Set<() => void>();

const listen = (listeners: Set<() => void>) => (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

const changeAccessToken = (token: string | null) => {
  if (accessToken === token) return;
  accessToken = token;
  receivedAt = Date.now();
  accessTokenListeners.forEach((listener) => listener());
};

/** For a login or a logout. A renewed token of the same session does not come through here. */
export const setAccessToken = (token: string | null) => {
  generation++;
  changeAccessToken(token);
};

export const getAccessToken = () => accessToken;

const EXPIRY_MARGIN_MS = 30_000;

/**
 * Whether the access token has run out, or is about to. Counted from when it arrived, for the clock of the phone may be
 * wrong. A token that cannot be read counts as run out.
 */
export const isAccessTokenStale = (now = Date.now()): boolean => {
  try {
    const part = accessToken!.split(".")[1]!.replace(/-/g, "+").replace(/_/g, "/");
    const { iat, exp } = JSON.parse(atob(part)) as { iat?: number; exp?: number };
    if (typeof iat !== "number" || typeof exp !== "number") return true;
    return now - receivedAt > (exp - iat) * 1000 - EXPIRY_MARGIN_MS;
  } catch {
    return true;
  }
};

/** Tells when there is another token. Returns what stops it. */
export const onAccessToken = listen(accessTokenListeners);

/** Tells when the server no longer renews the session: the user has to log in again. Returns what stops it. */
export const onSessionEnd = listen(sessionEndListeners);

// ======= Sample data =======
let mockModeEnabled = true;

/** Whether the app answers its own requests. Set once at the start, from `EXPO_PUBLIC_ENABLE_MOCK`. */
export const isMockModeEnabled = (): boolean => mockModeEnabled;

export const setMockMode = (enabled: boolean) => {
  mockModeEnabled = enabled;
};

const answerFromSample = async (config: InternalAxiosRequestConfig): Promise<AxiosResponse> => {
  let body = config.data;
  if (typeof body === "string") {
    try {
      body = JSON.parse(body);
    } catch {
      // Sent as text
    }
  }
  const data = await handleMockRequest(config.url || "", config.method || "GET", body, config.params);
  return { data, status: 200, statusText: "OK", headers: {}, config };
};

/** The renewal that is on its way, see `refreshAuthSession`. */
let refreshInFlight: Promise<string | null> | null = null;

// ======= Requests =======
const REQUEST_TIMEOUT_MS = 20_000;
/**
 * The server changes the refresh cookie before it answers: whoever gives up on the answer has lost the session. So it
 * gets much time, and nobody has to look at an empty screen meanwhile (`restoreSession`).
 */
const REFRESH_TIMEOUT_MS = 60_000;

type SessionRequest = InternalAxiosRequestConfig & { _retry?: boolean; _generation?: number };

/** Looks like a cancelled request: nobody has to be told. */
class SessionChangedError extends Error {
  readonly code = "ERR_CANCELED";
  constructor() {
    super("The session changed during the request");
  }
}

/** These calls do not go by the access token, and a 401 from them says nothing about the session. */
const usesOwnCredentials = (url = "") => {
  const path = url.split("?")[0] ?? "";
  return (
    [
      "/api/v1/auth/login",
      "/api/v1/auth/register",
      "/api/v1/auth/register/driver",
      "/api/v1/auth/refresh",
      "/api/v1/auth/password/forgot",
      "/api/v1/auth/password/check",
      "/api/v1/auth/password/reset",
    ].includes(path) ||
    path.startsWith("/api/v1/email/")
  );
};

export const http = axios.create({
  baseURL: getEnv().EXPO_PUBLIC_API_URL,
  // The refresh token is an HttpOnly cookie: the system keeps it, also after the app was closed
  withCredentials: true,
  timeout: REQUEST_TIMEOUT_MS,
  headers: { "Content-Type": "application/json", Accept: "application/json" },
});

http.interceptors.request.use(async (config: SessionRequest) => {
  if (config._generation !== undefined && config._generation !== generation) throw new SessionChangedError();
  config._generation = generation;
  // Each app has a refresh cookie of its own
  const role = getCurrentAppRole();
  config.headers.set("X-Eatzy-App", role === "superAdmin" ? "super-admin" : role);
  if (usesOwnCredentials(config.url)) config.headers.delete("Authorization");
  else {
    // Right after the start: without the token it would only be turned away, and be sent a second time
    if (!accessToken && refreshInFlight) {
      await refreshInFlight.catch(() => null);
      if (config._generation !== generation) throw new SessionChangedError();
    }
    if (accessToken) config.headers.set("Authorization", `Bearer ${accessToken}`);
  }
  if (mockModeEnabled) config.adapter = answerFromSample;
  return config;
});

// ======= Renewing the session =======

const isRefusal = (error: unknown) => {
  const status = (error as { statusCode?: unknown } | null)?.statusCode;
  return status === 400 || status === 401 || status === 403;
};

/**
 * Asks for a new access token with the refresh cookie. Everybody who needs one at the same time waits for the same
 * answer. `null` when the session is over; it throws when the server could not be reached, which ends nothing.
 */
export const refreshAuthSession = (): Promise<string | null> => {
  if (mockModeEnabled) return Promise.resolve(accessToken);
  if (refreshInFlight) return refreshInFlight;
  const startedIn = generation;
  const pending = (async () => {
    try {
      const body = (await http.get("/api/v1/auth/refresh", { timeout: REFRESH_TIMEOUT_MS })) as unknown as {
        data?: { access_token?: unknown };
      };
      const token = body?.data?.access_token;
      if (typeof token !== "string" || !token) throw new Error("The server sent no access token");
      changeAccessToken(token);
      return token;
    } catch (error) {
      if (startedIn !== generation) throw new SessionChangedError();
      if (!isRefusal(error)) throw error;
      setAccessToken(null);
      sessionEndListeners.forEach((listener) => listener());
      return null;
    }
  })();
  refreshInFlight = pending;
  const forget = () => {
    if (refreshInFlight === pending) refreshInFlight = null;
  };
  void pending.then(forget, forget);
  return pending;
};

/** The token for work outside a request, such as the location in the background. */
export const ensureValidToken = async (): Promise<string | null> => accessToken ?? refreshAuthSession();

// ======= Answers =======
/** What the server says about it, always with its status. An answer without a body says only the status. */
const toFailure = (error: AxiosError) => {
  const { response } = error;
  if (!response) return error;
  if (response.data && typeof response.data === "object") return { statusCode: response.status, ...response.data };
  return Object.assign(error, { statusCode: response.status });
};

http.interceptors.response.use(
  (response) => {
    const { _generation } = response.config as SessionRequest;
    if (_generation !== undefined && _generation !== generation) throw new SessionChangedError();
    return response.data ?? response;
  },
  async (error: AxiosError) => {
    const request = error.config as SessionRequest | undefined;
    if (!request || error.response?.status !== 401 || request._retry || usesOwnCredentials(request.url)) {
      return Promise.reject(toFailure(error));
    }
    if (request._generation !== generation) throw new SessionChangedError();
    request._retry = true;
    // Another request may have renewed the session while this one was on its way
    const sent = request.headers.get("Authorization");
    const token = accessToken && sent !== `Bearer ${accessToken}` ? accessToken : await refreshAuthSession();
    if (!token) return Promise.reject(toFailure(error));
    return http(request);
  },
);
