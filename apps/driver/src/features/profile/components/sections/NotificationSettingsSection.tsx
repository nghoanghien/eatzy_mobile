import React, { useState } from "react";
import { Pressable, Text, View } from "react-native";
import {
  AlertTriangle,
  Bell,
  MessageSquare,
  MotiView,
  Smartphone,
  Volume2,
  haptic,
} from "@repo/ui";
import { SwitchButton } from "@/components/ui/SwitchButton";

const PRIMARY_COLOR = "#78C841";

export default function NotificationSettingsSection() {
  const [notifications, setNotifications] = useState({
    push: true,
    sound: true,
    vibration: true,
    orders: true,
    messages: true,
    warnings: true,
  });

  const toggle = (key: keyof typeof notifications) => {
    setNotifications((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <MotiView
      from={{ opacity: 0, translateY: 10 }}
      animate={{ opacity: 1, translateY: 0 }}
      className="gap-3 pb-8 pt-2"
    >
      {/* Main Channel Settings */}
      <View
        className="bg-white rounded-[32px] overflow-hidden border border-gray-100"
        style={{ boxShadow: "0 0 25px rgba(0,0,0,0.04)" }}
      >
        <View className="p-6 border-b border-gray-50 bg-gray-50/30">
          <Text className="font-anton text-sm uppercase tracking-wider text-gray-400">
            Kênh thông báo
          </Text>
        </View>
        <View>
          <ToggleItem
            icon={<Bell size={20} color={PRIMARY_COLOR} />}
            title="Thông báo đẩy"
            description="Nhận thông báo khi có thông tin mới từ hệ thống"
            active={notifications.push}
            onToggle={() => toggle("push")}
          />
          <View className="h-[1px] bg-gray-50" />
          <ToggleItem
            icon={<Volume2 size={20} color={PRIMARY_COLOR} />}
            title="Âm thanh"
            description="Phát âm thanh khi nhận được thông báo"
            active={notifications.sound}
            onToggle={() => toggle("sound")}
          />
          <View className="h-[1px] bg-gray-50" />
          <ToggleItem
            icon={<Smartphone size={20} color={PRIMARY_COLOR} />}
            title="Rung"
            description="Rung điện thoại khi có thông báo quan trọng"
            active={notifications.vibration}
            onToggle={() => toggle("vibration")}
          />
        </View>
      </View>

      {/* Specific Content Settings */}
      <View
        className="bg-white rounded-[32px] overflow-hidden border border-gray-100"
        style={{ boxShadow: "0 0 25px rgba(0,0,0,0.04)" }}
      >
        <View className="p-6 border-b border-gray-50 bg-gray-50/30">
          <Text className="font-anton text-sm uppercase tracking-wider text-gray-400">
            Nội dung thông báo
          </Text>
        </View>
        <View>
          <ToggleItem
            icon={<Bell size={20} color={PRIMARY_COLOR} />}
            title="Đơn hàng mới"
            description="Thông báo khi có đơn hàng trong khu vực của bạn"
            active={notifications.orders}
            onToggle={() => toggle("orders")}
          />
          <View className="h-[1px] bg-gray-50" />
          <ToggleItem
            icon={<MessageSquare size={20} color={PRIMARY_COLOR} />}
            title="Tin nhắn khách hàng"
            description="Thông báo khi khách hàng nhắn tin cho bạn"
            active={notifications.messages}
            onToggle={() => toggle("messages")}
          />
          <View className="h-[1px] bg-gray-50" />
          <ToggleItem
            icon={<AlertTriangle size={20} color={PRIMARY_COLOR} />}
            title="Cảnh báo an toàn"
            description="Các thông tin quan trọng về tài khoản và an toàn"
            active={notifications.warnings}
            onToggle={() => toggle("warnings")}
          />
        </View>
      </View>

      <View className="px-6 pt-2 items-center">
        <Text className="text-[11px] text-gray-400 font-medium leading-4 text-center">
          * Các thiết lập này chỉ áp dụng cho ứng dụng Eatzy Driver trên thiết bị này.
        </Text>
      </View>
    </MotiView>
  );
}

function ToggleItem({
  icon,
  title,
  description,
  active,
  onToggle,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  active: boolean;
  onToggle: () => void;
}) {
  return (
    <Pressable
      onPress={() => {
        haptic.selection();
        onToggle();
      }}
      className="px-6 py-5 flex-row items-center justify-between gap-6 active:bg-gray-50/60"
    >
      <View className="flex-row items-start gap-6 flex-1 min-w-0">
        <View className="w-10 h-10 rounded-2xl bg-primary/10 items-center justify-center shrink-0">
          {icon}
        </View>
        <View className="flex-1 min-w-0">
          <Text className="font-bold text-[#1A1A1A] text-sm">{title}</Text>
          <Text className="text-[11px] text-gray-500 mt-0.5 leading-relaxed">{description}</Text>
        </View>
      </View>
      <SwitchButton active={active} onToggle={onToggle} size="sm" accessibilityLabel={title} />
    </Pressable>
  );
}
