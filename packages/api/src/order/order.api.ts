import { http } from "../http";
import type {
  IBackendRes,
  CreateOrderRequest,
  OrderResponse,
  CalculateDeliveryFeeRequest,
  DeliveryFeeResponse
} from "@repo/types";

export interface AdminDashboardStats {
  totalRevenue: number;
  todayRevenue: number;
  /** Percent; `null` when there is nothing to compare with. */
  revenueGrowth: number | null;
  totalOrders: number;
  todayOrders: number;
  orderGrowth: number | null;
  activeOrders: number;
  completedOrders: number;
  totalCustomers: number;
  totalRestaurants: number;
  activeDrivers: number;
  userGrowth: number | null;
  averageOrderValue: number;
}

export interface AdminDashboard {
  timezone: string;
  generatedAt: string;
  stats: AdminDashboardStats;
  revenueChartData: { date: string; label: string; value: number }[];
  orderTrendData: { date: string; label: string; value: number }[];
  topRestaurants: { id: string; name: string; revenue: number; type: string; image: string }[];
  recentActivities: { id: string; type: "order"; description: string; timestamp: string; status: string }[];
}

export type OrderPage = {
  result: OrderResponse[];
  meta: { page: number; pages: number; total: number; pageSize: number };
};
export type OrderPageParams = { page?: number; size?: number; filter?: string };

/**
 * Order API endpoints
 * Handles order creation, retrieval, and management
 */
export const orderApi = {
  /** GET /api/v1/earnings/driver/:id/total: what the settled orders brought in */
  getDriverTotalEarnings: (driverId: number) =>
    http.get<IBackendRes<{ totalEarnings: number }>>(`/api/v1/earnings/driver/${driverId}/total`) as unknown as Promise<
      IBackendRes<{ totalEarnings: number }>
    >,

  /** GET /api/v1/orders/dashboard */
  getAdminDashboard: () =>
    http.get<IBackendRes<AdminDashboard>>("/api/v1/orders/dashboard") as unknown as Promise<
      IBackendRes<AdminDashboard>
    >,

  /**
   * Calculate delivery fee
   * POST /api/v1/orders/delivery-fee
   */
  calculateDeliveryFee: async (request: CalculateDeliveryFeeRequest): Promise<IBackendRes<DeliveryFeeResponse>> => {
    return http.post<IBackendRes<DeliveryFeeResponse>>("/api/v1/orders/delivery-fee", request) as unknown as Promise<IBackendRes<DeliveryFeeResponse>>;
  },

  /**
   * Create a new order
   * POST /api/v1/orders
   * The same key for the same order: sent twice, it is still one order.
   */
  createOrder: async (request: CreateOrderRequest, idempotencyKey: string): Promise<IBackendRes<OrderResponse>> => {
    return http.post<IBackendRes<OrderResponse>>("/api/v1/orders", request, {
      headers: { "Idempotency-Key": idempotencyKey },
    }) as unknown as Promise<IBackendRes<OrderResponse>>;
  },

  /**
   * Get order by ID
   * GET /api/v1/orders/:id
   */
  getOrderById: async (orderId: number): Promise<IBackendRes<OrderResponse>> => {
    return http.get<IBackendRes<OrderResponse>>(`/api/v1/orders/${orderId}`) as unknown as Promise<IBackendRes<OrderResponse>>;
  },

  /**
   * Get orders by customer ID
   * GET /api/v1/orders/customer/:customerId
   */
  getOrdersByCustomerId: async (customerId: number, params?: OrderPageParams): Promise<IBackendRes<OrderPage>> => {
    return http.get<IBackendRes<OrderPage>>(`/api/v1/orders/customer/${customerId}`, { params }) as unknown as Promise<IBackendRes<OrderPage>>;
  },

  /**
   * Get orders by customer ID and status
   * GET /api/v1/orders/customer/:customerId?filter=orderStatus:'...'
   */
  getOrdersByCustomerIdAndStatus: async (
    customerId: number,
    orderStatus: OrderResponse["orderStatus"],
    params?: Pick<OrderPageParams, "page" | "size">
  ): Promise<IBackendRes<OrderPage>> => {
    return orderApi.getOrdersByCustomerId(customerId, { ...params, filter: `orderStatus:'${orderStatus}'` });
  },

  /**
   * Get orders for current logged-in customer (uses auth context)
   * GET /api/v1/orders/my-customer
   * Supports filter via query params: filter=orderStatus:'PENDING' or 'PLACED' etc.
   */
  getMyCustomerOrders: async (params?: {
    filter?: string;
    page?: number;
    size?: number;
    sort?: string;
  }): Promise<IBackendRes<{ result: OrderResponse[]; meta: { page: number; pages: number; total: number; pageSize: number } }>> => {
    return http.get<IBackendRes<{ result: OrderResponse[]; meta: { page: number; pages: number; total: number; pageSize: number } }>>("/api/v1/orders/my-customer", {
      params,
    }) as unknown as Promise<IBackendRes<{ result: OrderResponse[]; meta: { page: number; pages: number; total: number; pageSize: number } }>>;
  },

  /**
   * Cancel an order (customer)
   * PATCH /api/v1/orders/:id/customer/cancel
   */
  cancelOrder: async (orderId: number, cancellationReason: string): Promise<IBackendRes<OrderResponse>> => {
    return http.patch<IBackendRes<OrderResponse>>(`/api/v1/orders/${orderId}/customer/cancel`, {}, { params: { reason: cancellationReason } }) as unknown as Promise<IBackendRes<OrderResponse>>;
  },

  /**
   * Get orders for current owner's restaurant (uses auth context)
   * GET /api/v1/orders/my-restaurant
   * Supports filter via query params: filter=orderStatus~'PENDING' or 'PLACED' etc.
   */
  getMyRestaurantOrders: async (params?: {
    filter?: string;
    page?: number;
    size?: number;
  }): Promise<IBackendRes<{ result: OrderResponse[]; meta: { page: number; pages: number; total: number; pageSize: number } }>> => {
    return http.get<IBackendRes<{ result: OrderResponse[]; meta: { page: number; pages: number; total: number; pageSize: number } }>>("/api/v1/orders/my-restaurant", {
      params,
    }) as unknown as Promise<IBackendRes<{ result: OrderResponse[]; meta: { page: number; pages: number; total: number; pageSize: number } }>>;
  },

  /**
   * Get orders by restaurant ID
   * GET /api/v1/orders/restaurant/:restaurantId
   */
  getOrdersByRestaurantId: async (restaurantId: number, params?: OrderPageParams): Promise<IBackendRes<OrderPage>> => {
    return http.get<IBackendRes<OrderPage>>(`/api/v1/orders/restaurant/${restaurantId}`, { params }) as unknown as Promise<IBackendRes<OrderPage>>;
  },

  /**
   * Get orders by restaurant ID and status
   * GET /api/v1/orders/restaurant/:restaurantId/status/:orderStatus
   */
  getOrdersByRestaurantIdAndStatus: async (
    restaurantId: number,
    orderStatus: string
  ): Promise<IBackendRes<OrderResponse[]>> => {
    return http.get<IBackendRes<OrderResponse[]>>(`/api/v1/orders/restaurant/${restaurantId}/status/${orderStatus}`) as unknown as Promise<IBackendRes<OrderResponse[]>>;
  },

  /**
   * Get orders by driver ID
   * GET /api/v1/orders/driver/:driverId
   */
  getOrdersByDriverId: async (driverId: number, params?: OrderPageParams): Promise<IBackendRes<OrderPage>> => {
    return http.get<IBackendRes<OrderPage>>(`/api/v1/orders/driver/${driverId}`, { params }) as unknown as Promise<IBackendRes<OrderPage>>;
  },

  /**
   * Mark order as ready (restaurant)
   * PATCH /api/v1/orders/:id/restaurant/ready
   */
  markOrderAsReady: async (orderId: number): Promise<IBackendRes<OrderResponse>> => {
    return http.patch<IBackendRes<OrderResponse>>(`/api/v1/orders/${orderId}/restaurant/ready`, {}) as unknown as Promise<IBackendRes<OrderResponse>>;
  },

  /**
   * Accept order (restaurant)
   * PATCH /api/v1/orders/:id/restaurant/accept
   */
  acceptOrder: async (orderId: number): Promise<IBackendRes<OrderResponse>> => {
    return http.patch<IBackendRes<OrderResponse>>(`/api/v1/orders/${orderId}/restaurant/accept`, {}) as unknown as Promise<IBackendRes<OrderResponse>>;
  },

  /**
   * Reject order (restaurant)
   * PATCH /api/v1/orders/:id/restaurant/reject
   */
  rejectOrderByRestaurant: async (orderId: number, cancellationReason: string): Promise<IBackendRes<OrderResponse>> => {
    return http.patch<IBackendRes<OrderResponse>>(`/api/v1/orders/${orderId}/restaurant/reject`, {}, { params: { reason: cancellationReason } }) as unknown as Promise<IBackendRes<OrderResponse>>;
  },

  /**
   * Driver accepts order
   * PATCH /api/v1/orders/:id/driver/accept
   */
  acceptOrderByDriver: async (orderId: number): Promise<IBackendRes<OrderResponse>> => {
    return http.patch<IBackendRes<OrderResponse>>(`/api/v1/orders/${orderId}/driver/accept`, {}) as unknown as Promise<IBackendRes<OrderResponse>>;
  },

  /**
   * Driver rejects order
   * PATCH /api/v1/orders/:id/driver/reject
   */
  rejectOrderByDriver: async (orderId: number): Promise<IBackendRes<OrderResponse>> => {
    return http.patch<IBackendRes<OrderResponse>>(`/api/v1/orders/${orderId}/driver/reject`, {}) as unknown as Promise<IBackendRes<OrderResponse>>;
  },

  /**
   * Mark order as picked up (driver)
   * PATCH /api/v1/orders/:id/driver/picked-up
   */
  markOrderAsPickedUp: async (orderId: number): Promise<IBackendRes<OrderResponse>> => {
    return http.patch<IBackendRes<OrderResponse>>(`/api/v1/orders/${orderId}/driver/picked-up`, {}) as unknown as Promise<IBackendRes<OrderResponse>>;
  },

  /**
   * Mark order as arrived (driver)
   * PATCH /api/v1/orders/:id/driver/arrived
   */
  markOrderAsArrived: async (orderId: number): Promise<IBackendRes<OrderResponse>> => {
    return http.patch<IBackendRes<OrderResponse>>(`/api/v1/orders/${orderId}/driver/arrived`, {}) as unknown as Promise<IBackendRes<OrderResponse>>;
  },

  /**
   * Mark order as delivered (driver)
   * PATCH /api/v1/orders/:id/driver/delivered
   */
  markOrderAsDelivered: async (orderId: number): Promise<IBackendRes<OrderResponse>> => {
    return http.patch<IBackendRes<OrderResponse>>(`/api/v1/orders/${orderId}/driver/delivered`, {}) as unknown as Promise<IBackendRes<OrderResponse>>;
  },

  /**
   * Assign driver to order
   * PATCH /api/v1/orders/:id/assign-driver
   */
  assignDriver: async (orderId: number): Promise<IBackendRes<OrderResponse>> => {
    return http.patch<IBackendRes<OrderResponse>>(`/api/v1/orders/${orderId}/assign-driver`, {}) as unknown as Promise<IBackendRes<OrderResponse>>;
  },

  /**
   * Get orders for current user as driver (uses auth context)
   * GET /api/v1/orders/my-driver
   * Supports filter via query params: filter=orderStatus~'PENDING' or 'PLACED' etc.
   */
  getMyDriverOrders: async (params?: {
    filter?: string;
    page?: number;
    size?: number;
    sort?: string;
  }): Promise<IBackendRes<{ result: OrderResponse[]; meta: { page: number; pages: number; total: number; pageSize: number } }>> => {
    return http.get<IBackendRes<{ result: OrderResponse[]; meta: { page: number; pages: number; total: number; pageSize: number } }>>("/api/v1/orders/my-driver", {
      params,
    }) as unknown as Promise<IBackendRes<{ result: OrderResponse[]; meta: { page: number; pages: number; total: number; pageSize: number } }>>;
  },

  /**
   * Get all orders (Super Admin)
   * GET /api/v1/orders
   */
  getAllOrders: async (params?: {
    page?: number;
    size?: number;
    filter?: string;
  }): Promise<IBackendRes<{ result: OrderResponse[]; meta: { page: number; pages: number; total: number; pageSize: number } }>> => {
    return http.get<IBackendRes<{ result: OrderResponse[]; meta: { page: number; pages: number; total: number; pageSize: number } }>>("/api/v1/orders", {
      params,
    }) as unknown as Promise<IBackendRes<{ result: OrderResponse[]; meta: { page: number; pages: number; total: number; pageSize: number } }>>;
  },
};
