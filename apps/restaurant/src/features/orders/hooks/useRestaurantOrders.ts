import { useState, useMemo } from "react";
import { formatVnd } from "@repo/lib";

export type RestaurantTab = "pending" | "in_progress" | "waiting_driver";

export interface RestaurantOrder {
  id: string;
  customerName: string;
  customerPhone: string;
  items: { name: string; quantity: number; price: number; notes?: string }[];
  totalAmount: number;
  status: RestaurantTab;
  createdAt: string;
  deliveryAddress: string;
}

const INITIAL_ORDERS: RestaurantOrder[] = [
  {
    id: "EAT-8812",
    customerName: "Trần Anh Quân",
    customerPhone: "0901234567",
    items: [
      { name: "Phở Bò Tái Nạm Gầu", quantity: 2, price: 75000, notes: "Nhiều hành tây, ít bánh" },
      { name: "Quẩy Giòn", quantity: 2, price: 10000 },
      { name: "Trà Tắc Khổng Lồ", quantity: 1, price: 20000, notes: "50% đường, 100% đá" },
    ],
    totalAmount: 190000,
    status: "pending",
    createdAt: "Vừa xong",
    deliveryAddress: "Landmark 81, P.22, Bình Thạnh",
  },
  {
    id: "EAT-8811",
    customerName: "Lê Thị Thảo",
    customerPhone: "0912345678",
    items: [
      { name: "Cơm Sườn Bì Chả", quantity: 1, price: 65000, notes: "Cơm thêm" },
      { name: "Canh Khổ Qua Nhồi Thịt", quantity: 1, price: 25000 },
    ],
    totalAmount: 90000,
    status: "in_progress",
    createdAt: "8 phút trước",
    deliveryAddress: "45 Lê Duẩn, Bến Nghé, Quận 1",
  },
  {
    id: "EAT-8810",
    customerName: "Phạm Minh Hoàng",
    customerPhone: "0934567890",
    items: [
      { name: "Bún Bò Huế Đặc Biệt", quantity: 2, price: 85000 },
    ],
    totalAmount: 170000,
    status: "waiting_driver",
    createdAt: "15 phút trước",
    deliveryAddress: "Khu biệt thự Thảo Điền, TP. Thủ Đức",
  },
];

export function useRestaurantOrders() {
  const [activeTab, setActiveTab] = useState<RestaurantTab>("pending");
  const [orders, setOrders] = useState<RestaurantOrder[]>(INITIAL_ORDERS);
  const [selectedOrder, setSelectedOrder] = useState<RestaurantOrder | null>(null);

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => o.status === activeTab);
  }, [orders, activeTab]);

  const counts = useMemo(() => {
    return {
      pending: orders.filter((o) => o.status === "pending").length,
      in_progress: orders.filter((o) => o.status === "in_progress").length,
      waiting_driver: orders.filter((o) => o.status === "waiting_driver").length,
    };
  }, [orders]);

  const acceptOrder = (orderId: string) => {
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, status: "in_progress" } : o))
    );
  };

  const finishCooking = (orderId: string) => {
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, status: "waiting_driver" } : o))
    );
  };

  return {
    activeTab,
    setActiveTab,
    orders: filteredOrders,
    counts,
    selectedOrder,
    setSelectedOrder,
    acceptOrder,
    finishCooking,
    formatVnd,
  };
}
