import React, { useState, type ReactNode } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  Columns,
  EmptyState,
  FadeUp,
  ItemSheet,
  PullToRefresh,
  Scrim,
  ShimmerBox,
  sileo,
  useIsTablet,
  useItemSheetHandle,
  useReload,
} from "@repo/app-ui";
import { NAV_SPACE, count, pickImage, useCurrentTab, useNavOnScroll } from "@repo/app-ui/kit";
import { PlaceMap } from "@repo/app-ui/place";
import {
  Clock,
  Edit2,
  FileText,
  ImagePlus,
  ImageWithFallback,
  LoadingSpinner,
  MapPin,
  Pressable,
  RefreshCw,
  useOverlayState,
  type LucideIcon,
} from "@repo/ui";
import { useRestaurantSession } from "@/features/auth/hooks/useRestaurantSession";
import type { RestaurantDto } from "@/services/restaurant-api/contracts";
import { tellFailure } from "@/shared/tell";
import { uploadPicture } from "@/shared/upload";
import { Stars } from "@/features/reviews/ReviewCard";
import { draftFromStore } from "./draft";
import { HoursSheet } from "./HoursSheet";
import { InfoSheet } from "./InfoSheet";
import { PlaceEditor } from "./PlaceEditor";
import { parseSchedule } from "./schedule";
import { useRestaurantStore } from "./useRestaurantStore";
import { dayName, wholeWeek } from "./week";

export function StorePage() {
  const insets = useSafeAreaInsets();
  const onScroll = useNavOnScroll();
  const { restaurant: store, pending, save, refetch, error } = useRestaurantStore();
  const { user } = useRestaurantSession();
  const info = useItemSheetHandle<{ id: number }>();
  const hours = useItemSheetHandle<{ id: number }>();
  const place = useOverlayState();
  const { isReloading, reload } = useReload(refetch);
  const isTablet = useIsTablet();

  return (
    <View className="flex-1 bg-[#F7F7F7]">
      <ScrollView
        onScroll={onScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingTop: insets.top + 12,
          paddingHorizontal: isTablet ? 32 : 12,
          paddingBottom: NAV_SPACE + insets.bottom,
          gap: isTablet ? 16 : 12,
        }}
        refreshControl={
          <PullToRefresh
            onRefresh={reload}
            pullText="Pull to refresh"
            releaseText="Release to refresh"
            refreshingText="Refreshing"
          />
        }
      >
        {store && !isReloading ? (
          <>
            <Cover store={store} isSaving={pending} onSave={save} />
            <Columns gap={16} stackGap={12}>
              <FadeUp delay={80}>
                <Section icon={FileText} title="General information" onEdit={() => info.open({ id: store.id })}>
                  <Fact label="About" value={store.description || "Not set yet"} isLong />
                  <Fact label="Phone support" value={store.contactPhone || "Not set yet"} />
                  {user?.email ? <Fact label="Email address" value={user.email} /> : null}
                  {store.commissionRate !== undefined ? (
                    <View className="flex-row items-center justify-between rounded-[24px] bg-white px-4 py-3">
                      <Text className="text-[13px] font-bold text-gray-500">Commission rate</Text>
                      <View className="flex-row items-center gap-2">
                        <Text className="font-anton text-xl font-bold leading-[28px] text-[#1A1A1A]">
                          {store.commissionRate}%
                        </Text>
                        <View className="rounded-lg bg-gray-100 px-2 py-1">
                          <Text className="text-[9px] font-bold text-gray-500">FIXED</Text>
                        </View>
                      </View>
                    </View>
                  ) : null}
                </Section>
              </FadeUp>
              <FadeUp delay={140}>
                <Section icon={MapPin} title="Location & address" onEdit={() => place.setIsOpen(true)}>
                  <Text className="px-1 text-sm font-bold leading-5 text-[#1A1A1A]">{store.address}</Text>
                  <StoreMap store={store} />
                </Section>
              </FadeUp>
              <FadeUp delay={200}>
                <Section icon={Clock} title="Opening hours" onEdit={() => hours.open({ id: store.id })}>
                  <Week schedule={store.schedule} />
                </Section>
              </FadeUp>
            </Columns>
          </>
        ) : error && !isReloading ? (
          <EmptyState
            className="py-24"
            icon={RefreshCw}
            title="Could not load your store"
            description="Check your connection and try again."
            buttonText="Try again"
            onButtonPress={() => void refetch()}
          />
        ) : (
          <>
            <ShimmerBox className="h-[220px] rounded-[36px]" />
            <ShimmerBox className="h-[280px] rounded-[32px]" />
            <ShimmerBox className="h-[300px] rounded-[32px]" />
          </>
        )}
      </ScrollView>
      <ItemSheet handle={info.handle} first={store} delay={2000} isKeyed version={store && draftFromStore(store)}>
        {(sheet, formKey) =>
          store && (sheet.isPrepared || sheet.isInUse) ? (
            <InfoSheet key={formKey} sheet={sheet} store={store} isSaving={pending} onSave={save} />
          ) : null
        }
      </ItemSheet>
      <ItemSheet handle={hours.handle} first={store} delay={2600} isKeyed version={store?.schedule}>
        {(sheet, formKey) =>
          store && (sheet.isPrepared || sheet.isInUse) ? (
            <HoursSheet
              key={formKey}
              sheet={sheet}
              schedule={store.schedule}
              isSaving={pending}
              onSave={(schedule) => save({ schedule })}
            />
          ) : null
        }
      </ItemSheet>
      {store ? <PlaceEditor overlay={place} store={store} isSaving={pending} onSave={save} /> : null}
    </View>
  );
}

interface CoverProps {
  store: RestaurantDto;
  isSaving: boolean;
  onSave: ReturnType<typeof useRestaurantStore>["save"];
}

/** The store as customers find it. */
function Cover({ store, isSaving, onSave }: CoverProps) {
  const [isSending, setIsSending] = useState(false);
  const isTablet = useIsTablet();
  const isOpen = store.status === "OPEN";
  const reviews =
    (store.oneStarCount ?? 0) +
    (store.twoStarCount ?? 0) +
    (store.threeStarCount ?? 0) +
    (store.fourStarCount ?? 0) +
    (store.fiveStarCount ?? 0);

  const change = async () => {
    const picked = await pickImage(16 / 9);
    if (!picked) return;
    setIsSending(true);
    try {
      await onSave({ coverImageUrl: await uploadPicture(picked, "restaurants") });
      sileo.success({ title: "Cover photo changed", description: "Customers can see it now." });
    } catch (error) {
      tellFailure("Could not change the photo", error);
    } finally {
      setIsSending(false);
    }
  };

  return (
    <View
      className="overflow-hidden rounded-[36px] bg-[#1A1A1A]"
      style={[styles.cover, { height: isTablet ? 320 : 232 }]}
    >
      <View className="absolute inset-0">
        <ImageWithFallback
          source={store.coverImageUrl || store.avatarUrl}
          placeholderMode="horizontal"
          containerClassName="h-full w-full"
        />
      </View>
      <Scrim to="t" from="rgba(0,0,0,0.88)" via="rgba(0,0,0,0.45)" end="rgba(0,0,0,0.12)" />
      <View className="flex-1 justify-between p-5">
        <View className="flex-row items-center justify-between">
          <View className={`rounded-full px-3 py-1.5 ${isOpen ? "bg-primary" : "bg-red-500"}`}>
            <Text className={`text-xs font-bold tracking-tight ${isOpen ? "text-[#1A1A1A]" : "text-white"}`}>
              {isOpen ? "Open now" : "Closed"}
            </Text>
          </View>
          <Pressable
            onPress={() => void change()}
            disabled={isSaving || isSending}
            accessibilityRole="button"
            className="h-9 flex-row items-center gap-1.5 rounded-full border border-white/20 bg-black/40 px-3 active:scale-95"
          >
            {isSending ? <LoadingSpinner size={14} color="#FFFFFF" /> : <ImagePlus size={14} color="#FFFFFF" />}
            <Text className="text-xs font-bold tracking-tight text-white">Change cover photo</Text>
          </Pressable>
        </View>
        <View className="gap-1.5">
          <Text
            numberOfLines={2}
            className="font-anton text-[28px] font-bold uppercase leading-[38px] tracking-tight text-white"
          >
            {store.name}
          </Text>
          <View className="flex-row items-center gap-2">
            <Text className="text-sm font-bold tracking-tight text-white">{(store.averageRating ?? 0).toFixed(1)}</Text>
            <Stars rating={Math.round(store.averageRating ?? 0)} />
            <Text className="text-xs text-white/40">·</Text>
            <Text className="text-xs font-medium tracking-tight text-white/70">{count(reviews, "review")}</Text>
          </View>
          <Text numberOfLines={2} className="text-sm font-medium leading-5 tracking-tight text-white/90">
            {store.address}
          </Text>
          {store.contactPhone ? (
            <Text className="text-xs font-medium tracking-tight text-white/70">{store.contactPhone}</Text>
          ) : null}
        </View>
      </View>
    </View>
  );
}

interface SectionProps {
  icon: LucideIcon;
  title: string;
  onEdit: () => void;
  children: ReactNode;
}

const Section = ({ icon: Icon, title, onEdit, children }: SectionProps) => (
  <View className="gap-1.5 rounded-[32px] bg-gray-200/60 p-3">
    <View className="flex-row items-center gap-3 px-1 pb-1.5 pt-1">
      <View className="h-10 w-10 items-center justify-center rounded-full bg-[#1A1A1A]">
        <Icon size={18} color="#FFFFFF" />
      </View>
      <Text numberOfLines={1} className="flex-1 text-lg font-bold tracking-tight text-[#1A1A1A]">
        {title}
      </Text>
      <Pressable
        onPress={onEdit}
        hitSlop={6}
        accessibilityRole="button"
        accessibilityLabel={`Edit ${title.toLowerCase()}`}
        className="h-10 w-10 items-center justify-center rounded-full bg-white active:scale-90"
        style={styles.edit}
      >
        <Edit2 size={16} color="#1A1A1A" />
      </Pressable>
    </View>
    {children}
  </View>
);

const Fact = ({ label, value, isLong }: { label: string; value: string; isLong?: boolean }) => (
  <View className="rounded-[24px] bg-white px-4 py-3">
    <Text className="text-[13px] font-bold text-gray-500">{label}</Text>
    <Text numberOfLines={isLong ? undefined : 1} className="mt-0.5 text-sm font-bold leading-5 text-[#1A1A1A]">
      {value}
    </Text>
  </View>
);

/** Only drawn while its tab is the open one: a map keeps the phone busy. */
function StoreMap({ store }: { store: RestaurantDto }) {
  const isShown = useCurrentTab() === "store";
  const hasPlace = !!store.latitude && !!store.longitude;
  return (
    <View className="h-[220px] overflow-hidden rounded-[24px] bg-gray-100">
      {!hasPlace ? (
        <View className="flex-1 items-center justify-center gap-2">
          <MapPin size={22} color="#9CA3AF" />
          <Text className="text-xs font-bold text-gray-400">No place on the map yet</Text>
        </View>
      ) : isShown ? (
        <PlaceMap
          key={`${store.latitude},${store.longitude}`}
          language="en"
          isStill
          pickupPos={{ lat: store.latitude!, lng: store.longitude! }}
        />
      ) : null}
    </View>
  );
}

function Week({ schedule }: { schedule?: string }) {
  const stored = parseSchedule(schedule);
  if (stored.kind !== "valid" || stored.days.length === 0)
    return <Text className="px-1 pb-1 text-[13px] font-medium text-gray-500">No opening hours yet.</Text>;
  return (
    <View className="rounded-[24px] bg-white px-4 py-1.5">
      {wholeWeek(stored.days).map((day) => (
        <View key={day.day} className="min-h-[44px] flex-row items-center gap-3 py-2">
          <Text className="text-[13px] font-bold text-[#1A1A1A]">{dayName(day.day)}</Text>
          <View className="h-px flex-1 border-t border-dotted border-gray-300" />
          {day.isOpen && day.shifts.length > 0 ? (
            <View className="items-end">
              {day.shifts.map(({ open, close }) => (
                <Text key={open} className="text-[13px] font-semibold leading-5 text-gray-600">
                  {open} – {close}
                </Text>
              ))}
            </View>
          ) : (
            <View className="rounded-full bg-red-100 px-2.5 py-1">
              <Text className="text-[10px] font-bold text-red-600">CLOSED</Text>
            </View>
          )}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  cover: { boxShadow: "0 12px 30px rgba(0,0,0,0.15)" },
  edit: { boxShadow: "0 2px 6px rgba(0,0,0,0.08)" },
});
