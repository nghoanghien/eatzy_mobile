import React from "react";
import { View, Text } from "react-native";
import { cn } from "../tailwind";

export type StatusBadgeType =
  | "pending"
  | "in_progress"
  | "ready"
  | "delivering"
  | "completed"
  | "cancelled"
  | "success"
  | "warning"
  | "danger"
  | "info";

export interface StatusBadgeProps {
  status: StatusBadgeType | string;
  label?: string;
  className?: string;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, label, className }) => {
  const getBadgeClasses = () => {
    switch (status) {
      case "completed":
      case "success":
      case "ready":
        return {
          bg: "bg-lime-500/15 border border-lime-500/30",
          text: "text-lime-400",
          defaultLabel: "Hoàn tất",
        };
      case "in_progress":
      case "delivering":
      case "info":
        return {
          bg: "bg-sky-500/15 border border-sky-500/30",
          text: "text-sky-400",
          defaultLabel: "Đang xử lý",
        };
      case "pending":
      case "warning":
        return {
          bg: "bg-amber-500/15 border border-amber-500/30",
          text: "text-amber-400",
          defaultLabel: "Chờ xác nhận",
        };
      case "cancelled":
      case "danger":
        return {
          bg: "bg-red-500/15 border border-red-500/30",
          text: "text-red-400",
          defaultLabel: "Đã hủy",
        };
      default:
        return {
          bg: "bg-dark-border",
          text: "text-gray-300",
          defaultLabel: status,
        };
    }
  };

  const styleInfo = getBadgeClasses();

  return (
    <View className={cn("px-2.5 py-1 rounded-full items-center justify-center self-start", styleInfo.bg, className)}>
      <Text className={cn("text-xs font-semibold", styleInfo.text)}>{label || styleInfo.defaultLabel}</Text>
    </View>
  );
};

export default StatusBadge;
