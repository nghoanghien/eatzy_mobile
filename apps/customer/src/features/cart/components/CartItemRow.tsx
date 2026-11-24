import React from "react";
import { Text, View } from "react-native";
import type { CartItem } from "@repo/types";
import { formatVnd } from "@repo/lib";
import { ImageWithFallback, Minus, Plus, Trash, Pressable } from "@repo/ui";

interface CartItemRowProps {
  item: CartItem;
  disabled?: boolean;
  isFirst?: boolean;
  isLast?: boolean;
  onIncrement: (itemId: number, quantity: number) => void;
  onDecrement: (itemId: number, quantity: number) => void;
}

/** One cart line: thumbnail, name, chosen options and the quantity stepper. */
export default function CartItemRow({ item, disabled, isFirst, isLast, onIncrement, onDecrement }: CartItemRowProps) {
  const optionNames = Array.from(new Set((item.cartItemOptions ?? []).map((opt) => opt.menuOption.name)));

  return (
    <View className={`flex-row gap-5 ${isFirst ? "" : "pt-5"} ${isLast ? "" : "pb-5"}`}>
      <View className="w-20 h-20 rounded-[28px] overflow-hidden bg-gray-50 border-[3px] border-gray-100">
        <ImageWithFallback src={item.dish.image || ""} className="w-full h-full" contentFit="cover" />
      </View>
      <View className="flex-1 min-w-0">
        <View className="flex-row justify-between items-start mb-1">
          <Text numberOfLines={1} className="flex-1 font-bold text-[#1A1A1A] text-[16px] tracking-tight">
            {item.dish.name}
          </Text>
          <Text className="font-black text-[#154D1B] ml-2 text-sm pt-0.5">{formatVnd(item.dish.price)}</Text>
        </View>

        {optionNames.length > 0 && (
          <Text
            numberOfLines={2}
            className="text-[11px] text-gray-400 font-semibold mb-2 border-l-2 border-gray-100 pl-2"
          >
            {optionNames.join(", ")}
          </Text>
        )}

        <View className="flex-row items-center gap-2.5">
          <Pressable
            onPress={() => onDecrement(item.id, item.quantity)}
            disabled={disabled}
            className="w-7 h-7 rounded-xl bg-gray-100 items-center justify-center active:scale-90"
            style={{ opacity: disabled ? 0.5 : 1 }}
          >
            {item.quantity === 1 ? (
              <Trash size={14} color="#9CA3AF" strokeWidth={2.5} />
            ) : (
              <Minus size={14} color="#9CA3AF" strokeWidth={3} />
            )}
          </Pressable>
          <Text className="font-anton font-semibold text-sm min-w-[20px] text-center">{item.quantity}</Text>
          <Pressable
            onPress={() => onIncrement(item.id, item.quantity)}
            disabled={disabled}
            className="w-7 h-7 rounded-xl bg-primary items-center justify-center active:scale-90"
            style={{ opacity: disabled ? 0.5 : 1 }}
          >
            <Plus size={14} color="#154D1B" strokeWidth={3} />
          </Pressable>
        </View>
      </View>
    </View>
  );
}
