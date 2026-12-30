import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { walletApi } from "@repo/api";
import type { Restaurant } from "@repo/types";
import {
  Building2,
  Check,
  Clock,
  ImageWithFallback,
  Info,
  MapPin,
  Pencil,
  Phone,
  ShieldCheck,
  Star,
  Wallet,
  X,
} from "@repo/ui";
import {
  Avatar,
  Button,
  Card,
  count,
  Figure,
  InfoRow,
  Pill,
  Sheet,
  type SheetState,
  thousands,
  vnd,
} from "@repo/app-ui/kit";
import { accountState, storeStatus } from "@/shared/labels";

interface StoreDetailsProps {
  sheet: SheetState & { isInUse: boolean };
  store: Restaurant | null;
  onEdit: (store: Restaurant) => void;
  /** Of a store that waits for the decision. */
  onApprove: (store: Restaurant) => void;
  onReject: (store: Restaurant) => void;
}

const STARS = [
  { star: 5, key: "fiveStarCount" },
  { star: 4, key: "fourStarCount" },
  { star: 3, key: "threeStarCount" },
  { star: 2, key: "twoStarCount" },
  { star: 1, key: "oneStarCount" },
] as const;

export function StoreDetails({ sheet, store, onEdit, onApprove, onReject }: StoreDetailsProps) {
  const ownerId = store?.ownerId;
  const wallet = useQuery({
    queryKey: ["admin-wallet", ownerId],
    queryFn: async () => (await walletApi.getWalletByUserId(ownerId!)).data ?? null,
    // Not for the store that the sheet is only prepared with
    enabled: !!ownerId && sheet.isInUse,
  });
  if (!store) return null;

  const leaveFor = (open: (store: Restaurant) => void) => {
    sheet.close();
    open(store);
  };
  const average = store.averageRating ?? 0;
  const most = Math.max(1, ...STARS.map(({ key }) => store[key] ?? 0));
  const balance = wallet.isLoading ? "..." : wallet.data ? vnd(wallet.data.balance) : "--";

  return (
    <Sheet
      sheet={sheet}
      title="Store Profile"
      footer={
        store.status === "PENDING" ? (
          <>
            <Button label="Reject" icon={X} look="plain" onPress={() => leaveFor(onReject)} />
            <Button label="Approve" icon={Check} onPress={() => onApprove(store)} />
          </>
        ) : (
          <Button label="Edit" icon={Pencil} onPress={() => leaveFor(onEdit)} />
        )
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
            <Avatar isStore uri={store.avatarUrl} size={76} radius={24} />
          </View>
          <Text className="mt-2 font-anton text-2xl font-bold leading-[34px] text-[#1A1A1A]">{store.name}</Text>
          <Text className="text-[13px] font-medium text-gray-500">{store.address || "No address yet"}</Text>
          <View className="mt-3 flex-row flex-wrap gap-2">
            <Pill {...storeStatus(store.status)} />
            {store.foodTypes?.length ? (
              store.foodTypes.map(({ id, name }) => <Pill key={id} label={name} tone="blue" />)
            ) : (
              <Pill label="No food type" />
            )}
            {store.owner?.isActive === false ? <Pill label="Owner locked" tone="red" /> : null}
          </View>
        </View>
      </View>

      <Card title="Finance" icon={Wallet}>
        <View className="flex-row gap-3">
          <Figure label="Wallet balance" value={balance} tone="bg-lime-50" />
          <Figure label="Platform fee" value={`${store.commissionRate ?? 0}%`} />
        </View>
      </Card>

      <Card title="Partner Contact" icon={Phone}>
        <InfoRow icon={Phone} label="Phone number" value={store.contactPhone} canCopy />
        <InfoRow icon={MapPin} label="Location" value={store.address} canCopy />
        <InfoRow icon={Building2} label="Store owner" value={store.owner?.name} />
        <InfoRow icon={ShieldCheck} label="Account" value={<Pill {...accountState(store.owner?.isActive)} />} />
      </Card>

      <Card title="About" icon={Info}>
        <Text className="text-[14px] font-medium leading-[22px] text-gray-600">
          {store.description || "This store has no introduction yet."}
        </Text>
      </Card>

      <Card title="Ratings" icon={Star}>
        <View className="flex-row items-center gap-5">
          <View className="items-center">
            <Text className="font-anton text-[44px] font-bold leading-[58px] text-[#1A1A1A]">{average.toFixed(1)}</Text>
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
              {count(store.reviewCount ?? 0, "review")}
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

      <Card title="Opening Hours" icon={Clock}>
        <InfoRow icon={Clock} label="Hours" value={store.schedule || "Not set yet"} />
      </Card>
    </Sheet>
  );
}

const styles = StyleSheet.create({ bar: { height: "100%", borderRadius: 4, backgroundColor: "#84CC16" } });
