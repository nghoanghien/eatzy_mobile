import type {
  IReqLoginDTO,
  IUserLogin,
  OrderResponse,
  ResultPaginationDTO,
} from "../index";
export type {
  BackendRestaurantDetailDTO as RestaurantWireDto,
  BackendDishDTO as DishWireDto,
  BackendRestaurantMenuDTO as MenuWireDto,
} from "./web-wire";

export type LoginRequest = IReqLoginDTO;
export type SessionUser = IUserLogin;
// Session result discards the optional JSON refresh token; cookies remain network-owned.
export type LoginResult = { access_token: string; user: IUserLogin };
export type AccountResult = { user: SessionUser };
export type Page<T> = ResultPaginationDTO<T[]>;
export type PageParams = {
  page?: number;
  size?: number;
  sort?: string;
  filter?: string;
};

// Detail wire DTO; UI-only aggregates are computed after decoding.
export type RestaurantDto = import("./web-wire").BackendRestaurantDetailDTO & {
  /** Why an administrator refused the store. */
  rejectionReason?: string;
};
// Workflow metadata is optional compatibility data, absent from the web order DTO.
export type RestaurantOrderDto = OrderResponse & {
  workflowStatus?: string;
  driverOfferExpiresAt?: string | null;
};

export type Method = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
export type HttpRequest = {
  method: Method;
  path: string;
  query?: Record<string, string | number | undefined>;
  body?: unknown;
  /** Each field of the body as one of a form, for files. */
  isForm?: boolean;
  /** The answer comes as it is, without `statusCode` and `data` around it. */
  isPlain?: boolean;
  /** For what takes the server longer than usual. */
  timeoutMs?: number;
  headers?: Record<string, string>;
  signal?: AbortSignal;
};
export type HttpResponse = {
  status: number;
  headers: Record<string, string>;
  body?: unknown;
};
export type Transport = {
  send: (request: HttpRequest) => Promise<HttpResponse>;
  // Only the mock transport owns an in-memory cookie jar. Native HttpOnly
  // cookies remain owned by networking, never by Zustand or UI code.
  clearCredentials?: () => void;
};
export type Decoder<T> = (value: unknown) => T;
