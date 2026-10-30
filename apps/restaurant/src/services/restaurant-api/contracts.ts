import type {
  IReqLoginDTO,
  IUserLogin,
  OrderResponse,
  ResultPaginationDTO,
} from "@repo/types";

export type LoginRequest = IReqLoginDTO;
export type SessionUser = IUserLogin;
// The shared login DTO still permits a JSON refresh token. This boundary does not.
export type LoginResult = { access_token: string; user: SessionUser };
export type AccountResult = { user: SessionUser };
export type Page<T> = ResultPaginationDTO<T[]>;
export type PageParams = {
  page?: number;
  size?: number;
  sort?: string;
  filter?: string;
};

export type RestaurantDto = {
  id: number;
  name: string;
  slug: string;
  address: string;
  status: string;
  description?: string | null;
  contactPhone?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  avatarUrl?: string | null;
  coverImageUrl?: string | null;
  schedule?: string | null;
  commissionRate?: number | null;
  averageRating?: number | null;
  reviewCount?: number | null;
  owner?: { id: number; name: string } | null;
};

export type RestaurantOrderDto = Omit<
  OrderResponse,
  | "assignedAt"
  | "restaurantCommissionAmount"
  | "restaurantNetEarning"
  | "vouchers"
> & {
  workflowStatus?: string;
  assignedAt?: string | null;
  driverOfferExpiresAt?: string | null;
  restaurantCommissionAmount?: number | null;
  restaurantNetEarning?: number | null;
  vouchers?: { id: number; code: string | null }[];
};

export type Method = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
export type HttpRequest = {
  method: Method;
  path: string;
  query?: Record<string, string | number | undefined>;
  body?: unknown;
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
