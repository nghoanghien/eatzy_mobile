import type {
  AccountResult,
  Decoder,
  HttpRequest,
  LoginRequest,
  LoginResult,
  SessionUser,
  Transport,
} from "@repo/types/restaurant-contract/contracts";
import {
  decodeAccount,
  decodeLogin,
  decodeVoid,
} from "@repo/types/restaurant-contract/decoders";
import {
  cancelled,
  RestaurantApiError,
} from "@repo/types/restaurant-contract/errors";
import { unwrap } from "./transport";

export type SessionSnapshot = {
  epoch: number;
  status: "anonymous" | "authenticating" | "authenticated" | "signing-out";
  user: SessionUser | null;
};
/** The server says no, which is not the same as no answer. */
const isRefusal = (error: unknown) =>
  error instanceof RestaurantApiError && [400, 401, 403].includes(error.status);

type ResourceRequest<T> = HttpRequest & { decode: Decoder<T> };

// Access credentials never appear in the public snapshot or persistent storage.
// All requests are bound to an identity epoch, including successful responses.
export class RestaurantSession {
  private snapshot: SessionSnapshot = {
    epoch: 0,
    status: "anonymous",
    user: null,
  };
  private accessToken: string | null = null;
  private listeners = new Set<() => void>();
  private boundaries = new Set<() => void>();
  private controllers = new Set<AbortController>();
  private refreshPromise: Promise<void> | undefined;
  private credentialListeners = new Set<(token: string | null) => void>();

  constructor(private readonly transport: Transport) {}

  // Internal networking integration; credentials are never added to UI snapshots.
  observeCredentials(listener: (token: string | null) => void): () => void {
    this.credentialListeners.add(listener);
    listener(this.accessToken);
    return () => {
      this.credentialListeners.delete(listener);
    };
  }
  private notifyCredentials() {
    this.credentialListeners.forEach((listener) => listener(this.accessToken));
  }

  getSnapshot = (): SessionSnapshot => this.snapshot;
  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };
  onIdentityBoundary = (listener: () => void): (() => void) => {
    this.boundaries.add(listener);
    return () => {
      this.boundaries.delete(listener);
    };
  };

  private publish(
    status: SessionSnapshot["status"],
    user: SessionUser | null,
  ): void {
    this.snapshot = { ...this.snapshot, status, user };
    this.notifyCredentials();
    this.listeners.forEach((listener) => listener());
  }

  private changeIdentity(
    status: SessionSnapshot["status"] = "anonymous",
  ): number {
    this.controllers.forEach((controller) => controller.abort());
    this.controllers.clear();
    this.accessToken = null;
    this.refreshPromise = undefined;
    this.transport.clearCredentials?.();
    this.snapshot = { epoch: this.snapshot.epoch + 1, status, user: null };
    this.notifyCredentials();
    this.boundaries.forEach((listener) => listener());
    this.listeners.forEach((listener) => listener());
    return this.snapshot.epoch;
  }

  private assertCurrent(epoch: number): void {
    if (epoch !== this.snapshot.epoch) throw cancelled();
  }

  private async send(request: HttpRequest, epoch: number) {
    this.assertCurrent(epoch);
    if (request.signal?.aborted) throw cancelled();
    const controller = new AbortController();
    const abort = () => controller.abort();
    request.signal?.addEventListener("abort", abort, { once: true });
    this.controllers.add(controller);
    try {
      const response = await this.transport.send({
        ...request,
        headers: { ...request.headers },
        signal: controller.signal,
      });
      this.assertCurrent(epoch);
      if (controller.signal.aborted) throw cancelled();
      return response;
    } catch (error) {
      if (controller.signal.aborted || epoch !== this.snapshot.epoch)
        throw cancelled();
      throw error;
    } finally {
      this.controllers.delete(controller);
      request.signal?.removeEventListener("abort", abort);
    }
  }

  private validateIdentity(result: LoginResult, expectedUserId?: number): void {
    if (result.user.role.name !== "RESTAURANT") {
      throw new RestaurantApiError(
        "This account does not belong to a store.",
        403,
        "ROLE_FORBIDDEN",
      );
    }
    if (expectedUserId !== undefined && result.user.id !== expectedUserId) {
      throw new RestaurantApiError(
        "Your session has changed. Please log in again.",
        401,
      );
    }
  }

  async login(credentials: LoginRequest): Promise<SessionUser> {
    const epoch = this.changeIdentity("authenticating");
    try {
      const result = unwrap(
        await this.send(
          {
            method: "POST",
            path: "/api/v1/auth/login",
            body: {
              username: credentials.username.trim(),
              password: credentials.password,
            },
          },
          epoch,
        ),
        decodeLogin,
      );
      this.validateIdentity(result);
      this.accessToken = result.access_token;
      this.publish("authenticated", result.user);
      return result.user;
    } catch (error) {
      if (epoch === this.snapshot.epoch) {
        this.accessToken = null;
        this.transport.clearCredentials?.();
        this.publish("anonymous", null);
      }
      throw error;
    }
  }

  /**
   * Signs in again with the refresh cookie that the phone has kept. `false` when it is no longer good for that; it
   * throws when the server cannot be reached.
   */
  async restore(): Promise<boolean> {
    if (this.snapshot.status !== "anonymous") return !!this.snapshot.user;
    const { epoch } = this.snapshot;
    this.publish("authenticating", null);
    try {
      const result = unwrap(
        await this.send(
          { method: "GET", path: "/api/v1/auth/refresh" },
          epoch,
        ),
        decodeLogin,
      );
      this.validateIdentity(result);
      this.accessToken = result.access_token;
      this.publish("authenticated", result.user);
      return true;
    } catch (error) {
      if (epoch === this.snapshot.epoch) this.publish("anonymous", null);
      if (isRefusal(error)) return false;
      throw error;
    }
  }

  /**
   * The same at once, as the user the phone remembers. The requests wait for the server, and when it refuses, the
   * session is over.
   */
  resume(user: SessionUser): void {
    if (this.snapshot.status !== "anonymous") return;
    this.publish("authenticated", user);
    // A server out of reach ends nothing: the next request asks again
    void this.refresh().catch(() => {});
  }

  async refresh(): Promise<void> {
    if (this.refreshPromise) return this.refreshPromise;
    const { epoch, user } = this.snapshot;
    if (!user) throw new RestaurantApiError("Please log in again.", 401);
    const pending = (async () => {
      try {
        const result = unwrap(
          await this.send(
            { method: "GET", path: "/api/v1/auth/refresh" },
            epoch,
          ),
          decodeLogin,
        );
        this.validateIdentity(result, user.id);
        this.accessToken = result.access_token;
        this.publish("authenticated", result.user);
      } catch (error) {
        if (epoch === this.snapshot.epoch && isRefusal(error))
          this.changeIdentity();
        throw error;
      }
    })();
    this.refreshPromise = pending;
    try {
      await pending;
    } finally {
      if (this.refreshPromise === pending) this.refreshPromise = undefined;
    }
  }

  async request<T>(request: ResourceRequest<T>): Promise<T> {
    const { epoch, user, status } = this.snapshot;
    if (status !== "authenticated" || !user) {
      throw new RestaurantApiError("Please log in to go on.", 401);
    }
    if (
      request.path.startsWith("/api/v1/auth/") &&
      request.path !== "/api/v1/auth/account" &&
      request.path !== "/api/v1/auth/password/change"
    ) {
      throw new RestaurantApiError(
        "This address can only be used by the session itself.",
        400,
      );
    }
    const dispatch = (token: string) =>
      this.send(
        {
          ...request,
          headers: { ...request.headers, Authorization: `Bearer ${token}` },
        },
        epoch,
      );
    // Resumed, and the server has not answered yet
    if (!this.accessToken) await this.refresh();
    this.assertCurrent(epoch);
    if (request.signal?.aborted) throw cancelled();
    const sentToken = this.accessToken;
    if (!sentToken) throw new RestaurantApiError("Please log in to go on.", 401);
    let response = await dispatch(sentToken);
    if (request.signal?.aborted) throw cancelled();
    if (response.status === 401) {
      // A late 401 for an already-refreshed token must not start another refresh.
      if (this.accessToken === sentToken) await this.refresh();
      this.assertCurrent(epoch);
      if (!this.accessToken)
        throw new RestaurantApiError("Your session has expired.", 401);
      response = await dispatch(this.accessToken);
      if (response.status === 401) {
        this.changeIdentity();
        throw new RestaurantApiError(
          "Your session has expired. Please log in again.",
          401,
        );
      }
    }
    this.assertCurrent(epoch);
    if (request.signal?.aborted) throw cancelled();
    return unwrap(response, request.decode, request.isPlain);
  }

  /** Without a session. */
  private async post(path: string, body: Record<string, string>): Promise<unknown> {
    const { epoch } = this.snapshot;
    return unwrap(await this.send({ method: "POST", path, body }, epoch), (data) => data);
  }

  /** An account for the owner of a store. It can be used once the code from the email has been entered. */
  register = (credentials: { email: string; password: string }) =>
    this.post("/api/v1/auth/register/restaurant", credentials);
  async verifyEmail(email: string, otpCode: string): Promise<void> {
    const answer = await this.post("/api/v1/email/verify-otp", { email, otpCode });
    if ((answer as { success?: unknown } | null)?.success !== true)
      throw new RestaurantApiError("Your email address could not be confirmed.", 400);
  }
  resendCode = (email: string) => this.post("/api/v1/email/resend", { email });

  /** A forgotten password: by the email address and a code. */
  private async recover(step: "forgot" | "check" | "reset", body: Record<string, string>): Promise<void> {
    await this.post(`/api/v1/auth/password/${step}`, body);
  }
  forgotPassword = (email: string) => this.recover("forgot", { email });
  checkPasswordCode = (email: string, code: string) =>
    this.recover("check", { email, code });
  resetPassword = (email: string, code: string, newPassword: string) =>
    this.recover("reset", { email, code, newPassword });

  /** The session goes on with the new password. */
  changePassword = (currentPassword: string, newPassword: string) =>
    this.request({
      method: "POST",
      path: "/api/v1/auth/password/change",
      body: { currentPassword, newPassword },
      decode: () => undefined,
    });

  async account(signal?: AbortSignal): Promise<AccountResult> {
    const result = await this.request({
      method: "GET",
      path: "/api/v1/auth/account",
      signal,
      decode: decodeAccount,
    });
    if (
      result.user.role.name !== "RESTAURANT" ||
      result.user.id !== this.snapshot.user?.id
    ) {
      this.changeIdentity();
      throw new RestaurantApiError("Your session is not valid.", 401);
    }
    this.publish("authenticated", result.user);
    return result;
  }

  async logout(): Promise<void> {
    const token = this.accessToken;
    // Remove the UI identity and private cache before awaiting the server.
    // Keep the cookie jar until dispatch so logout can revoke its old session.
    this.controllers.forEach((controller) => controller.abort());
    this.controllers.clear();
    this.accessToken = null;
    this.refreshPromise = undefined;
    this.snapshot = {
      epoch: this.snapshot.epoch + 1,
      status: "signing-out",
      user: null,
    };
    this.boundaries.forEach((listener) => listener());
    this.listeners.forEach((listener) => listener());
    const epoch = this.snapshot.epoch;
    this.notifyCredentials();
    try {
      if (token)
        unwrap(
          await this.send(
            {
              method: "POST",
              path: "/api/v1/auth/logout",
              headers: { Authorization: `Bearer ${token}` },
            },
            epoch,
          ),
          decodeVoid,
        );
    } finally {
      if (epoch === this.snapshot.epoch) {
        this.transport.clearCredentials?.();
        this.publish("anonymous", null);
      }
    }
  }
}
