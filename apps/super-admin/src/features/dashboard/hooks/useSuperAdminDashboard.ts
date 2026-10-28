import { useMemo } from "react";
import { formatVnd } from "@repo/lib";

export interface KpiMetric {
  id: string;
  title: string;
  value: string;
  trend: string;
  isPositive: boolean;
  icon: string;
}

export function useSuperAdminDashboard() {
  const kpis: KpiMetric[] = [
    {
      id: "gmv",
      title: "Tổng GMV Hôm Nay",
      value: "148.500.000 ₫",
      trend: "+18.4%",
      isPositive: true,
      icon: "💎",
    },
    {
      id: "orders",
      title: "Tổng Đơn Hoàn Tất",
      value: "1.248 đơn",
      trend: "+12.1%",
      isPositive: true,
      icon: "📦",
    },
    {
      id: "drivers",
      title: "Tài Xế Hoạt Động",
      value: "342 tài xế",
      trend: "+5.6%",
      isPositive: true,
      icon: "🛵",
    },
    {
      id: "merchants",
      title: "Nhà Hàng Đang Mở",
      value: "186 quán",
      trend: "+9.2%",
      isPositive: true,
      icon: "🏪",
    },
  ];

  const weeklyRevenue = [
    { day: "Th 2", amount: 110, formatted: "110M" },
    { day: "Th 3", amount: 125, formatted: "125M" },
    { day: "Th 4", amount: 118, formatted: "118M" },
    { day: "Th 5", amount: 135, formatted: "135M" },
    { day: "Th 6", amount: 162, formatted: "162M" },
    { day: "Th 7", amount: 195, formatted: "195M" },
    { day: "CN", amount: 210, formatted: "210M" },
  ];

  const recentOrders = [
    { id: "EAT-991", customer: "Trần Bảo Nam", restaurant: "Pizza 4P's Saigon", total: 460000, status: "completed", time: "2p trước" },
    { id: "EAT-990", customer: "Đặng Thuỳ Chi", restaurant: "Phở Thìn Lò Đúc", total: 155000, status: "delivering", time: "5p trước" },
    { id: "EAT-989", customer: "Ngô Quang Hải", restaurant: "Cơm Tấm Ba Ghiền", total: 95000, status: "in_progress", time: "11p trước" },
    { id: "EAT-988", customer: "Vũ Hải Đăng", restaurant: "Highlands Coffee Landmark", total: 112000, status: "pending", time: "14p trước" },
  ];

  const topRestaurants = [
    { id: 1, name: "Pizza 4P's Bến Thành", ordersCount: 248, revenue: 86500000, rating: 4.9 },
    { id: 2, name: "Phở Thìn Lò Đúc", ordersCount: 195, revenue: 27300000, rating: 4.8 },
    { id: 3, name: "Cơm Tấm Ba Ghiền", ordersCount: 182, revenue: 19800000, rating: 4.7 },
  ];

  return {
    kpis,
    weeklyRevenue,
    recentOrders,
    topRestaurants,
    formatVnd,
  };
}
