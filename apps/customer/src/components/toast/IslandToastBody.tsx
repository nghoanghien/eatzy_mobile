import React from "react";
import { Text, View } from "react-native";
import { Image } from "expo-image";
import {
  AlertCircle,
  Bike,
  Check,
  ChevronRight,
  Heart,
  HeartOff,
  MotiView,
  Store,
  Trash2,
  type LucideIcon,
  Pressable,
} from "@repo/ui";
import { Shake } from "./Shake";
import type { ToastItem } from "./toast-store";

const POP = { type: "spring", stiffness: 400, damping: 20 } as const;
const FALLBACK_DISH = "https://images.unsplash.com/photo-1513104890138-7c749659a591?q=80&w=400&auto=format&fit=crop";

const RED = "#FB4141";
const ORANGE = "#FF9B2F";

interface BodyProps {
  toast: ToastItem;
  onDismiss: () => void;
}

function IconTile({
  icon: Icon,
  color,
  className,
  size = 24,
  fill,
}: {
  icon: LucideIcon;
  color: string;
  className: string;
  size?: number;
  fill?: string;
}) {
  return (
    <MotiView
      from={{ scale: 0.8, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={POP}
      className={`w-10 h-10 rounded-2xl items-center justify-center ${className}`}
    >
      <Icon size={size} color={color} fill={fill ?? "transparent"} />
    </MotiView>
  );
}

function Photo({ uri, className }: { uri?: string; className: string }) {
  return (
    <MotiView
      from={{ scale: 0.8, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      className={`overflow-hidden ${className}`}
    >
      <Image source={{ uri: uri || FALLBACK_DISH }} style={{ width: "100%", height: "100%" }} contentFit="cover" />
    </MotiView>
  );
}

function Lines({
  title,
  titleClass,
  subtitle,
  subtitleClass = "text-white/40",
  lines,
}: {
  title: string;
  titleClass: string;
  subtitle?: string;
  subtitleClass?: string;
  lines?: number;
}) {
  return (
    <View className="flex-1 min-w-0">
      <Text className={titleClass}>{title}</Text>
      {subtitle ? (
        <Text numberOfLines={lines} className={`text-[12px] leading-[17px] ${subtitleClass}`}>
          {subtitle}
        </Text>
      ) : null}
    </View>
  );
}

/** A line of text coming in from the left. */
function SlideIn({ delay, children }: { delay: number; children: React.ReactNode }) {
  return (
    <MotiView
      from={{ opacity: 0, translateX: -10 }}
      animate={{ opacity: 1, translateX: 0 }}
      transition={{ type: "spring", stiffness: 500, damping: 25, delay }}
    >
      {children}
    </MotiView>
  );
}

const DISPLAY = "text-white font-anton font-bold text-[17px] leading-[21px] uppercase tracking-wide";
const STRONG = "font-semibold text-[15px] leading-[19px]";

/** What the toast shows once open: the port of the web `renderCustomDescription`. */
export function IslandToastBody({ toast, onDismiss }: BodyProps) {
  const { actionType, avatarUrl, chips, action } = toast;
  const title = toast.bodyTitle ?? toast.title;
  const description = toast.description ?? "";

  switch (actionType) {
    case "favorite_add":
      return (
        <View className="flex-row items-center gap-4 py-1">
          <MotiView
            from={{ scale: 0, rotate: "-30deg" }}
            animate={{ scale: 1, rotate: "0deg" }}
            transition={POP}
            className="w-10 h-10 rounded-2xl bg-rose-500 items-center justify-center"
            style={{ boxShadow: "0 10px 15px -3px rgba(244,63,94,0.3), 0 4px 6px -4px rgba(244,63,94,0.3)" }}
          >
            <Heart size={24} color="#000" fill="#000" />
          </MotiView>
          <View className="flex-1 min-w-0">
            <SlideIn delay={100}>
              <Text className={DISPLAY}>{description}</Text>
            </SlideIn>
            <SlideIn delay={200}>
              <Text className="text-[12px] leading-[17px] text-white/50">{title}</Text>
            </SlideIn>
          </View>
        </View>
      );

    case "favorite_remove":
      return (
        <View className="flex-row items-center gap-4 py-1">
          <IconTile
            icon={HeartOff}
            color="rgba(255,255,255,0.4)"
            size={20}
            className="bg-white/10 border border-white/5"
          />
          <Lines title={description} titleClass={DISPLAY} subtitle={title} />
          <View className="w-8 h-8 rounded-full border border-white/10 items-center justify-center opacity-40">
            <ChevronRight size={16} color="#fff" />
          </View>
        </View>
      );

    case "review_validation":
      return (
        <View className="flex-row items-center gap-4 py-1">
          <Shake axis="y" steps={[0, -5, 0]} duration={500} times={2}>
            <IconTile icon={AlertCircle} color={ORANGE} className="bg-[#FF9B2F]/20 border border-[#FF9B2F]/30" />
          </Shake>
          <Lines
            title="Thông tin còn thiếu"
            titleClass="font-bold text-[15px] leading-[19px] text-[#FF9B2F]"
            subtitle={title}
            lines={1}
          />
        </View>
      );

    case "error":
    case "favorite_error":
    case "review_restaurant_error":
    case "review_driver_error":
    case "profile_update_error":
      return (
        <View className="flex-row items-start gap-4 py-1">
          <Shake steps={[-4, 4, -4, 4, 0]} duration={400}>
            <IconTile icon={AlertCircle} color={RED} className="bg-[#FB4141]/20 border border-[#FB4141]/30" />
          </Shake>
          <Lines
            title="Thao tác không thành công"
            titleClass="font-bold text-[15px] leading-[19px] text-[#FB4141] mb-0.5"
            subtitle={description || title}
          />
        </View>
      );

    case "order_place":
      return (
        <View className="py-2 gap-5">
          <View className="flex-row items-center gap-4">
            <Photo uri={avatarUrl} className="w-14 h-14 rounded-[22px] border-2 border-white/50" />
            <View className="flex-1 min-w-0">
              <Text numberOfLines={1} className="text-white font-anton font-bold text-[19px] leading-[24px] uppercase">
                {title}
              </Text>
              <Text className="text-white/60 text-[13px] mt-1 font-medium">Đang tìm tài xế phù hợp...</Text>
            </View>
          </View>
          {action && (
            <Pressable
              onPress={() => {
                action.onClick();
                onDismiss();
              }}
              className="w-full py-3 rounded-2xl bg-white/10 border border-white/5 items-center active:bg-white/20 active:scale-[0.98]"
            >
              <Text className="text-white font-bold text-sm">Xem đơn hàng</Text>
            </Pressable>
          )}
        </View>
      );

    case "order_cancel":
      return (
        <View className="flex-row items-center gap-4 py-1">
          <Shake steps={[-2, 2, -2, 2, 0]} duration={400}>
            <IconTile icon={Trash2} color="#78C841" size={20} className="bg-primary/20 border border-primary/30" />
          </Shake>
          <Lines title={description || "Hủy đơn hàng"} titleClass={`${STRONG} text-white`} subtitle={title} />
        </View>
      );

    case "cart_add":
      return (
        <View className="flex-row items-center gap-3 py-1">
          <Photo uri={avatarUrl} className="w-12 h-12 rounded-2xl border-2 border-white" />
          <View className="flex-1 min-w-0">
            <Text className="text-white font-anton font-bold text-[17px] leading-[21px] uppercase">{description}</Text>
            {chips?.length ? (
              <Text className="text-white/50 text-[11px] font-medium italic mt-1 pr-2">{chips.join(", ")}</Text>
            ) : (
              <Text className="text-white/40 text-[10px] font-medium mt-1">Đã sẵn sàng để thưởng thức!</Text>
            )}
          </View>
        </View>
      );

    case "review_restaurant_success":
    case "review_driver_success":
      return (
        <View className="flex-row items-center gap-4 py-1">
          {avatarUrl ? (
            <Photo uri={avatarUrl} className="w-10 h-10 rounded-2xl border-2 border-white" />
          ) : (
            <IconTile
              icon={actionType === "review_restaurant_success" ? Store : Bike}
              color="#000"
              fill="#000"
              size={20}
              className="bg-primary"
            />
          )}
          <Lines title={title} titleClass={`${STRONG} text-white`} subtitle={description} lines={1} />
        </View>
      );

    case "profile_update_success":
      return (
        <View className="flex-row items-center gap-4 py-1">
          <View className="w-12 h-12">
            <Photo uri={avatarUrl} className="w-12 h-12 rounded-2xl border-2 border-white" />
            <MotiView
              from={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", stiffness: 400, delay: 300 }}
              className="absolute -bottom-1 -right-1 w-5 h-5 bg-lime-500 rounded-full items-center justify-center border-2 border-slate-900"
            >
              <Check size={10} strokeWidth={4} color="#000" />
            </MotiView>
          </View>
          <Lines
            title={title}
            titleClass={`${STRONG} text-white mb-1`}
            subtitle={description}
            subtitleClass="text-white/50 font-medium"
          />
        </View>
      );

    case "store_closed":
      return (
        <View className="flex-row items-center gap-4 py-1">
          <Shake
            steps={[-2, 2, -2, 2, 0]}
            duration={500}
            times={-1}
            pause={2000}
            className="w-12 h-12 bg-red-500/20 rounded-2xl items-center justify-center border border-red-500/30"
          >
            <View>
              <Store size={28} color="#EF4444" strokeWidth={2.5} />
              <View className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 rounded-full border-2 border-slate-900 items-center justify-center">
                <View className="w-1.5 h-1.5 bg-white rounded-full" />
              </View>
            </View>
          </Shake>
          <Lines
            title="Nhà hàng tạm đóng cửa"
            titleClass="font-semibold text-[17px] leading-[21px] text-red-500 tracking-tight mb-0.5"
            subtitle={description || "Vui lòng chọn quán khác hoặc quay lại sau nhé!"}
            subtitleClass="text-white/50"
            lines={1}
          />
          <View className="w-8 h-8 rounded-full bg-white/5 items-center justify-center opacity-30">
            <ChevronRight size={16} color="#fff" />
          </View>
        </View>
      );

    case "new_message":
      return (
        <View className="py-2 gap-3">
          <View className="flex-row items-center gap-3">
            {avatarUrl ? (
              <Photo uri={avatarUrl} className="w-12 h-12 rounded-full border-2 border-white/20" />
            ) : (
              <View className="w-12 h-12 rounded-full border-2 border-white/20 bg-white/10 items-center justify-center">
                <Bike size={24} color="#fff" />
              </View>
            )}
            <View className="flex-1 min-w-0">
              <View className="flex-row items-center justify-between gap-2">
                <Text numberOfLines={1} className="flex-1 text-white font-bold text-[15px] leading-[19px]">
                  {title}
                </Text>
                <View className="bg-white/5 px-2 py-0.5 rounded-full">
                  <Text className="text-[10px] text-white/40 font-semibold uppercase tracking-wider">Tin nhắn mới</Text>
                </View>
              </View>
              <Text numberOfLines={2} className="text-white/80 text-[13px] mt-1 font-medium">
                {description}
              </Text>
            </View>
          </View>
          <View className="flex-row gap-2 mt-1">
            <Pressable
              onPress={() => {
                action?.onClick();
                onDismiss();
              }}
              className="flex-1 py-2.5 rounded-xl bg-white/10 border border-white/5 items-center active:bg-white/20 active:scale-[0.98]"
            >
              <Text className="text-white font-bold text-xs">Trả lời</Text>
            </Pressable>
            <Pressable onPress={onDismiss} className="px-4 py-2.5 rounded-xl active:scale-[0.98]">
              <Text className="text-white/50 font-bold text-xs">Bỏ qua</Text>
            </Pressable>
          </View>
        </View>
      );

    default:
      return <Text className="text-[14.8px] leading-5 font-medium text-white/50">{description}</Text>;
  }
}
