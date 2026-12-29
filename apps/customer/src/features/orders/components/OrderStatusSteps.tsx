import React from "react";
import { Text, View } from "react-native";
import { Bike, Home, MotiView, Package, Store, type LucideIcon } from "@repo/ui";
import { LoopView } from "@repo/app-ui";

interface Step {
  key: string;
  label: string;
  icon: LucideIcon;
}

const STEPS: Step[] = [
  { key: "PREPARING", label: "Confirmed", icon: Store },
  { key: "READY", label: "Prepared", icon: Package },
  { key: "PICKED_UP", label: "Delivering", icon: Bike },
  { key: "DELIVERED", label: "Delivered", icon: Home },
];

/** Map backend status to the 4 UI stages (0-3). */
function getActiveIndex(status: string) {
  switch (status) {
    case "READY":
    case "DRIVER_ASSIGNED":
      return 1;
    case "PICKED_UP":
    case "ARRIVED":
      return 2;
    case "DELIVERED":
      return 3;
    default:
      return 0;
  }
}

function getStatusDisplay(status: string) {
  switch (status) {
    case "UNPAID": return "Đang chờ thanh toán...";
    case "PENDING": return "Đang chờ xác nhận...";
    case "PLACED": return "Đã đặt hàng thành công";
    case "PREPARING": return "Nhà hàng đang chuẩn bị";
    case "READY": return "Món ăn đã sẵn sàng";
    case "DRIVER_ASSIGNED": return "Tài xế đang đến lấy";
    case "PICKED_UP": return "Đang giao hàng đến bạn";
    case "ARRIVED": return "Tài xế đã đến điểm giao";
    case "DELIVERED": return "Giao hàng thành công";
    default: return "Đang cập nhật...";
  }
}

/** From the end of the track to the middle of the first circle: `px-4` and half of `w-8`. */
const FIRST = 32;

/** Four-stage progress bar with pulsing current stage (white track, lime fill). */
export default function OrderStatusSteps({ status }: { status: string; createdAt?: string }) {
  const activeIndex = getActiveIndex(status);
  const [trackWidth, setTrackWidth] = React.useState(0);

  // To the middle of the circle: the round end of the bar would leave a gap before it
  const between = Math.max(trackWidth - FIRST * 2, 0) / (STEPS.length - 1);
  const fillWidth = activeIndex === 3 ? trackWidth : FIRST + activeIndex * between;

  return (
    <View className="gap-3 w-full">
      <View className="pl-3">
        <Text className="text-white text-lg font-bold font-anton tracking-tight">{getStatusDisplay(status)}</Text>
      </View>

      <View className="relative pt-2 pb-10">
        <View className="relative h-[12px] justify-center" onLayout={(e) => setTrackWidth(e.nativeEvent.layout.width)}>
          <View className="absolute inset-x-0 h-full bg-white rounded-full" />
          <MotiView
            animate={{ width: fillWidth }}
            transition={{ type: "timing", duration: 800 }}
            className="absolute left-0 h-full bg-primary rounded-full"
          />

          <View className="absolute inset-0 flex-row justify-between items-center px-4">
            {STEPS.map((step, index) => {
              const isActive = index <= activeIndex;
              const isCurrent = index === activeIndex;
              const Icon = step.icon;
              return (
                <View key={step.key} className="items-center">
                  <View
                    className={`w-8 h-8 rounded-full items-center justify-center border-2 ${
                      isActive ? "bg-primary border-primary" : "bg-white border-white"
                    }`}
                    style={{ boxShadow: "0 2px 6px rgba(0,0,0,0.15)" }}
                  >
                    <Icon size={14} strokeWidth={2.5} color={isActive ? "#000" : "#9CA3AF"} />
                    {isCurrent && status !== "DELIVERED" && (
                      <LoopView
                        from={{ opacity: 0.8, scale: 1 }}
                        to={{ opacity: 0, scale: 1.5 }}
                        duration={2000}
                        style={{ position: "absolute", top: -4, left: -4, right: -4, bottom: -4 }}
                      >
                        <View className="flex-1 rounded-full border-2 border-primary" />
                      </LoopView>
                    )}
                  </View>
                  <Text
                    className="absolute text-[9px] font-bold text-gray-500"
                    style={{ top: 40, width: 70, textAlign: "center" }}
                  >
                    {step.label}
                  </Text>
                </View>
              );
            })}
          </View>
        </View>
      </View>
    </View>
  );
}
