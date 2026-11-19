import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { walletApi } from "@repo/api";
import type { Restaurant } from "@repo/types";
import {
  Building2,
  Clock,
  Globe,
  ImageWithFallback,
  Info,
  MapPin,
  Pencil,
  Phone,
  ShieldCheck,
  Star,
  Wallet,
} from "@repo/ui";
import { Avatar } from "@/components/Avatar";
import { Button } from "@/components/Button";
import { Card, Figure, InfoRow } from "@/components/Details";
import { Pill } from "@/components/Pill";
import { Sheet, type SheetState } from "@/components/Sheet";
import { thousands, vnd } from "@/shared/format";
import { accountState, storeStatus } from "@/shared/labels";

interface StoreDetailsProps {
  sheet: SheetState & { isInUse: boolean };
  store: Restaurant | null;
  onEdit: (store: Restaurant) => void;
}

const STARS = [
  { star: 5, key: "fiveStarCount" },
  { star: 4, key: "fourStarCount" },
  { star: 3, key: "threeStarCount" },
  { star: 2, key: "twoStarCount" },
  { star: 1, key: "oneStarCount" },
] as const;

export function StoreDetails({ sheet, store, onEdit }: StoreDetailsProps) {
  const ownerId = store?.owner?.id;
  const wallet = useQuery({
    queryKey: ["admin-wallet", ownerId],
    queryFn: async () => (await walletApi.getWalletByUserId(ownerId!)).data ?? null,
    // Not for the store that the sheet is only prepared with
    enabled: !!ownerId && sheet.isInUse,
  });
  if (!store) return null;

  const average = store.averageRating ?? 0;
  const most = Math.max(1, ...STARS.map(({ key }) => store[key] ?? 0));
  const balance = wallet.isLoading ? "..." : wallet.data ? vnd(wallet.data.balance) : "--";

  return (
    <Sheet
      sheet={sheet}
      title="Hồ sơ cửa hàng"
      footer={
        <Button
          label="Chỉnh sửa"
          icon={Pencil}
          onPress={() => {
            sheet.close();
            onEdit(store);
          }}
        />
      }
    >
      <View className="overflow-hidden rounded-[32px] bg-white">
        <View className="h-40 bg-gray-100">
          <ImageWithFallback
            source={store.coverImageUrl}
            placeholderMode="horizontal"
            containerClassName="w-full h-full"
          />
        </View>
        <View className="px-5 pb-5">
          <View className="-mt-9 self-start rounded-[28px] border-4 border-white bg-white">
            <Avatar name={store.name} uri={store.avatarUrl} size={76} radius={24} />
          </View>
          <Text className="mt-2 font-anton text-2xl font-bold leading-[34px] text-[#1A1A1A]">{store.name}</Text>
          <Text className="text-[13px] font-medium text-gray-500">{store.address || "Chưa có địa chỉ"}</Text>
          <View className="mt-3 flex-row flex-wrap gap-2">
            <Pill {...storeStatus(store.status)} />
            <Pill label={store.restaurantTypes?.name || "Đối tác"} tone="blue" />
            {store.owner?.isActive === false ? <Pill label="Đối tác bị khóa" tone="red" /> : null}
          </View>
        </View>
      </View>

      <Card title="Tài chính" icon={Wallet}>
        <View className="flex-row gap-3">
          <Figure label="Số dư ví" value={balance} tone="bg-lime-50" />
          <Figure label="Phí nền tảng" value={`${store.commissionRate ?? 0}%`} />
        </View>
      </Card>

      <Card title="Liên hệ đối tác" icon={Phone}>
        <InfoRow icon={Phone} label="Số điện thoại" value={store.contactPhone} canCopy />
        <InfoRow icon={MapPin} label="Khu vực hoạt động" value={store.address} canCopy />
        <InfoRow icon={Building2} label="Chủ cửa hàng" value={store.owner?.name} />
        <InfoRow icon={ShieldCheck} label="Tài khoản" value={<Pill {...accountState(store.owner?.isActive)} />} />
        <InfoRow icon={Globe} label="Trang công khai" value={store.slug ? `/restaurant/${store.slug}` : ""} canCopy />
      </Card>

      <Card title="Giới thiệu" icon={Info}>
        <Text className="text-[14px] font-medium leading-[22px] text-gray-600">
          {store.description || "Cửa hàng chưa có phần giới thiệu."}
        </Text>
      </Card>

      <Card title="Đánh giá" icon={Star}>
        <View className="flex-row items-center gap-5">
          <View className="items-center">
            <Text className="font-anton text-[44px] font-bold leading-[58px] text-[#1A1A1A]">
              {average.toFixed(1).replace(".", ",")}
            </Text>
            <View className="flex-row gap-0.5">
              {[1, 2, 3, 4, 5].map((n) => (
                <Star
                  key={n}
                  size={13}
                  color={n <= Math.round(average) ? "#F59E0B" : "#E5E7EB"}
                  fill={n <= Math.round(average) ? "#F59E0B" : "#E5E7EB"}
                />
              ))}
            </View>
            <Text className="mt-1 text-[11px] font-semibold text-gray-400">
              {thousands(store.reviewCount ?? 0)} lượt
            </Text>
          </View>
          <View className="flex-1 gap-2">
            {STARS.map(({ star, key }) => {
              const count = store[key] ?? 0;
              return (
                <View key={star} className="flex-row items-center gap-2">
                  <Text className="w-3 text-xs font-bold text-gray-500">{star}</Text>
                  <View className="h-2 flex-1 rounded-full bg-gray-100">
                    <View style={[styles.bar, { width: `${(count / most) * 100}%` }]} />
                  </View>
                  <Text className="w-9 text-right text-xs font-semibold text-gray-500">{thousands(count)}</Text>
                </View>
              );
            })}
          </View>
        </View>
      </Card>

      <Card title="Lịch hoạt động" icon={Clock}>
        <InfoRow icon={Clock} label="Giờ mở cửa" value={store.schedule || "Chưa thiết lập"} />
      </Card>
    </Sheet>
  );
}

const styles = StyleSheet.create({ bar: { height: "100%", borderRadius: 4, backgroundColor: "#84CC16" } });
