export type RestaurantTab = "pending" | "in_progress" | "waiting_driver";

export interface OrderItemOption {
  variant?: {
    name: string;
    price: number;
  };
  addons?: Array<{
    name: string;
    price: number;
  }>;
}

export interface OrderItem {
  id: string;
  name: string;
  quantity: number;
  price: number;
  notes?: string;
  options?: OrderItemOption;
}

export interface OrderCustomer {
  id?: string;
  name: string;
  phoneNumber?: string;
  avatar?: string;
}

export interface OrderDeliveryLocation {
  address: string;
  distance?: string;
  lat?: number;
  lng?: number;
}

export interface OrderDriver {
  id?: string;
  name: string;
  phoneNumber?: string;
  vehiclePlate?: string;
  statusText?: string;
}

export interface RestaurantOrder {
  id: string;
  code: string;
  status: RestaurantTab | "picked" | "completed" | "cancelled" | "unsupported";
  rawOrderStatus: string;
  paymentMethod?: string;
  paymentStatus?: string;
  workflowStatus?: string;
  driverAcceptance: "finding" | "pending" | "accepted";
  driverOfferExpiresAt?: string | null;
  customer: OrderCustomer;
  deliveryLocation: OrderDeliveryLocation;
  driver?: OrderDriver;
  items: OrderItem[];
  subtotal: number;
  fee: number;
  discount: number;
  restaurantCommissionAmount: number | null;
  restaurantNetEarning: number | null;
  total: number;
  createdAt: string;
  timeOnly: string;
  customerNotes?: string;
  cancellationReason?: string;
}

export interface OrderCounts {
  pending: number;
  in_progress: number;
  waiting_driver: number;
  all?: number;
}
