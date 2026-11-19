import React, { useEffect, useState } from "react";
import { Text, View } from "react-native";
import { restaurantApi } from "@repo/api";
import { ShimmerBox } from "@repo/app-ui";
import { Check, Pressable } from "@repo/ui";
import { Avatar } from "@/components/Avatar";
import { Button } from "@/components/Button";
import { TextField } from "@/components/Fields";
import { useAdminList, type ListParams } from "@/hooks/useAdminList";
import { contains } from "@/shared/query";

const load = (params: ListParams) => restaurantApi.getAllRestaurants(params);
const TYPING_MS = 400;

interface StorePickerProps {
  ids: number[];
  onChange: (ids: number[]) => void;
}

/** The stores a campaign is for. What was chosen stays chosen while searching for others. */
export function StorePicker({ ids, onChange }: StorePickerProps) {
  const [text, setText] = useState("");
  const [search, setSearch] = useState("");
  useEffect(() => {
    const timer = setTimeout(() => setSearch(text.trim()), TYPING_MS);
    return () => clearTimeout(timer);
  }, [text]);
  const list = useAdminList("admin-store-picker", load, { size: 10, filter: contains(["name"], search) || undefined });

  return (
    <View className="gap-3">
      <TextField
        label="Chọn cửa hàng"
        value={text}
        onChangeText={setText}
        placeholder="Tìm theo tên"
        autoCorrect={false}
      />
      <View className="flex-row items-center justify-between px-1">
        <Text className="text-[13px] font-bold text-gray-700">{ids.length} đã chọn</Text>
        {ids.length ? (
          <Pressable onPress={() => onChange([])} hitSlop={10} accessibilityRole="button">
            <Text className="text-[13px] font-bold text-red-600">Bỏ chọn hết</Text>
          </Pressable>
        ) : null}
      </View>
      {list.isLoading
        ? [0, 1, 2].map((i) => (
            <View key={i} className="flex-row items-center gap-3 rounded-[24px] border border-gray-100 p-2.5">
              <View className="h-[42px] w-[42px] rounded-[14px] bg-gray-100" />
              <ShimmerBox tone="gray100" className="h-4 w-36 rounded-md" />
            </View>
          ))
        : list.rows.map((store) => {
            const id = Number(store.id);
            const isOn = ids.includes(id);
            return (
              <Pressable
                key={id}
                onPress={() => onChange(isOn ? ids.filter((other) => other !== id) : [...ids, id])}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: isOn }}
                className={`flex-row items-center gap-3 rounded-[24px] border p-2.5 active:scale-[0.98] ${
                  isOn ? "border-lime-400 bg-lime-50" : "border-gray-100 bg-white"
                }`}
              >
                <Avatar name={store.name} uri={store.avatarUrl} size={42} radius={14} />
                <Text numberOfLines={1} className="flex-1 text-[15px] font-semibold text-gray-900">
                  {store.name}
                </Text>
                <View
                  className={`h-6 w-6 items-center justify-center rounded-full ${isOn ? "bg-lime-500" : "bg-gray-100"}`}
                >
                  {isOn ? <Check size={14} color="#FFFFFF" strokeWidth={3.5} /> : null}
                </View>
              </Pressable>
            );
          })}
      {!list.isLoading && list.rows.length === 0 ? (
        <Text className="py-6 text-center text-sm font-semibold text-gray-400">Không tìm thấy cửa hàng nào</Text>
      ) : null}
      {list.hasMore ? (
        <View className="flex-row">
          <Button look="plain" label="Xem thêm" isLoading={list.isLoadingMore} onPress={list.loadMore} />
        </View>
      ) : null}
    </View>
  );
}
