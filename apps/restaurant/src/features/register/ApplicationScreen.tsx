import React, { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Keyboard, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Redirect, router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { EmptyState, sileo, useBackHandler, usePageSide } from "@repo/app-ui";
import { Button, Card, ChoiceField, ImageField, Labelled, TextField } from "@repo/app-ui/kit";
import { useMobileExitGuard } from "@repo/hooks";
import { getErrorMessage } from "@repo/lib";
import { appStoreStorage } from "@repo/store";
import {
  ArrowLeft,
  ChevronRight,
  CloudOff,
  KeyboardAwareScreen,
  LogOut,
  MapPin,
  Pressable,
  useOverlayState,
  useSwipeConfirmation,
} from "@repo/ui";
import { useRestaurantSession } from "@/features/auth";
import { applicationQuery } from "@/features/auth/application";
import { useLogout } from "@/features/auth/session";
import { PlaceWindow } from "@/features/store/PlaceWindow";
import { restaurantApi } from "@/services/restaurant-api";
import type { RestaurantDto } from "@/services/restaurant-api/contracts";
import { tellIncomplete } from "@/shared/tell";
import { uploadPicture } from "@/shared/upload";
import { applicationOf, formOf, issuesOf, MAX_ABOUT, packForm, readForm } from "./form";

const KEPT = "eatzy-restaurant-application";

/** What an owner says about their store, to open it or to put right what it was refused for. */
export function ApplicationScreen() {
  const { epoch, user } = useRestaurantSession();
  const { data: store, isPending, isError, refetch } = useQuery(applicationQuery(epoch, user?.id));
  if (isPending || isError)
    return (
      <View className="flex-1 items-center justify-center bg-[#F7F7F7] px-6">
        <StatusBar style="dark" />
        {isError ? (
          <EmptyState
            icon={CloudOff}
            title="Could not reach the server"
            description="Check your connection and try again."
            buttonText="Try again"
            onButtonPress={() => void refetch()}
          />
        ) : (
          <ActivityIndicator color="#78C841" />
        )}
      </View>
    );
  if (store && store.status !== "REJECTED") return <Redirect href="/pending-review" />;
  return <Application refused={store} />;
}

function Application({ refused }: { refused: RestaurantDto | null }) {
  const insets = useSafeAreaInsets();
  const side = usePageSide(720, 12);
  const client = useQueryClient();
  const logout = useLogout();
  const { confirm } = useSwipeConfirmation();
  const { epoch, user } = useRestaurantSession();
  const userId = user?.id;
  const place = useOverlayState();
  const [form, setForm] = useState(
    () => (refused ? null : readForm(appStoreStorage.getString(KEPT), userId)) ?? formOf(refused),
  );
  const [isChecked, setIsChecked] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const { data: types = [], isError: hasNoTypes } = useQuery({
    queryKey: ["auth-restaurant", epoch, userId, "store-types"],
    queryFn: ({ signal }) => restaurantApi.application.types(signal),
    staleTime: 10 * 60_000,
    meta: { persist: false, skipGlobalError: true },
  });
  const set = (patch: Partial<typeof form>) => setForm((now) => ({ ...now, ...patch }));
  const issues = issuesOf(form);
  // Nobody is kept from applying because the list did not come
  if (hasNoTypes) delete issues.typeId;
  const shown: typeof issues = isChecked ? issues : {};

  /** Sent, or thrown away: it must not be saved again. */
  const isOver = useRef(false);
  useEffect(() => {
    if (userId !== undefined && !refused && !isOver.current) appStoreStorage.set(KEPT, packForm(userId, form));
  }, [userId, refused, form]);
  const forget = () => {
    isOver.current = true;
    appStoreStorage.remove(KEPT);
  };

  const leave = () =>
    confirm({
      title: "Log out?",
      description: "This removes what you filled in from this phone. To go on later, just close the app.",
      confirmText: "Slide to log out",
      type: "warning",
      onConfirm: () => {
        forget();
        return logout();
      },
    });
  const back = () => router.replace("/pending-review");
  useBackHandler(!!refused && !isSending, back);
  useMobileExitGuard(!refused, () =>
    sileo.success({ title: "Saved on this phone", description: "Press back again to exit.", duration: 2000 }),
  );

  const send = async () => {
    if (Object.keys(issues).length) {
      setIsChecked(true);
      return tellIncomplete("Look for the fields in red.");
    }
    setIsSending(true);
    try {
      const [avatarUrl, coverImageUrl] = await Promise.all([
        uploadPicture(form.avatarUrl, "restaurants"),
        form.coverImageUrl ? uploadPicture(form.coverImageUrl, "restaurants") : "",
      ]);
      // They are not sent again when somebody has to try once more
      const complete = { ...form, avatarUrl, coverImageUrl };
      setForm(complete);
      const application = applicationOf(complete);
      try {
        await (refused
          ? restaurantApi.application.sendAgain(application)
          : restaurantApi.application.send(application));
      } catch (error) {
        // Sent before, and only the answer was lost
        if (!/already has a restaurant/i.test(getErrorMessage(error))) throw error;
      }
      forget();
      await client.fetchQuery(applicationQuery(epoch, userId)).catch(() => undefined);
      router.replace("/pending-review");
    } catch (error) {
      sileo.error({
        title: "Could not send your application",
        description: refused ? getErrorMessage(error) : `${getErrorMessage(error)} Nothing is lost: try again.`,
      });
    } finally {
      setIsSending(false);
    }
  };

  return (
    <View className="flex-1 bg-[#F7F7F7]" style={{ paddingTop: insets.top }}>
      <StatusBar style="dark" />
      <View className="h-20 flex-row items-center gap-3" style={{ paddingHorizontal: side + 4 }}>
        <Pressable
          onPress={refused ? back : leave}
          disabled={isSending}
          accessibilityRole="button"
          accessibilityLabel={refused ? "Back" : "Log out"}
          className="h-10 w-10 items-center justify-center rounded-full border border-gray-100 bg-white active:scale-90"
          style={styles.back}
        >
          {refused ? <ArrowLeft size={20} color="#374151" /> : <LogOut size={18} color="#374151" />}
        </Pressable>
        <View className="flex-1">
          <Text className="font-anton text-2xl font-bold uppercase leading-[34px] tracking-tight text-[#1A1A1A]">
            Your store
          </Text>
          <Text className="mt-0.5 text-xs font-medium text-gray-400">
            {refused ? "Change what is needed and send it again" : "An administrator looks at it before you open"}
          </Text>
        </View>
      </View>
      <KeyboardAwareScreen
        safeBottom={false}
        bottomOffset={24}
        contentContainerStyle={[styles.content, { paddingHorizontal: side }]}
      >
        <View className="gap-4">
          {refused?.rejectionReason ? (
            <View className="rounded-[28px] bg-red-50 p-5">
              <Text className="text-[13px] font-bold leading-5 text-red-600">{refused.rejectionReason}</Text>
            </View>
          ) : null}
          <Card>
            <View className="gap-5">
              <TextField
                label="Store name"
                isRequired
                value={form.name}
                onChangeText={(name) => set({ name })}
                placeholder="As customers will see it"
                maxLength={120}
                error={shown.name}
              />
              <TextField
                label="Phone of the store"
                isRequired
                value={form.contactPhone}
                onChangeText={(contactPhone) => set({ contactPhone })}
                placeholder="09..."
                keyboardType="phone-pad"
                maxLength={20}
                error={shown.contactPhone}
              />
              {types.length ? (
                <ChoiceField
                  label="What do you mostly sell?"
                  isRequired
                  options={types.map(({ id, name }) => ({ value: String(id), label: name }))}
                  value={String(form.typeId ?? "")}
                  onChange={(id) => set({ typeId: Number(id) })}
                  error={shown.typeId}
                />
              ) : null}
              <TextField
                label="About"
                value={form.description}
                onChangeText={(description) => set({ description })}
                placeholder="What your store is known for"
                multiline
                maxLength={MAX_ABOUT}
              />
            </View>
          </Card>
          <Card>
            <Labelled label="Where is it?" isRequired error={shown.address}>
              <Pressable
                onPress={() => {
                  Keyboard.dismiss();
                  place.setIsOpen(true);
                }}
                accessibilityRole="button"
                accessibilityLabel={form.address ? `Change the place, ${form.address}` : "Choose the place on the map"}
                className={`min-h-14 flex-row items-center gap-3 rounded-3xl border bg-white px-5 py-3.5 active:scale-[0.98] ${
                  shown.address ? "border-red-300" : "border-gray-200"
                }`}
              >
                <MapPin size={18} color={form.address ? "#65A30D" : "#9CA3AF"} strokeWidth={2.4} />
                <Text className={`flex-1 text-[15px] font-bold ${form.address ? "text-[#1A1A1A]" : "text-gray-400"}`}>
                  {form.address || "Choose it on the map"}
                </Text>
                <ChevronRight size={18} color="#9CA3AF" />
              </Pressable>
            </Labelled>
          </Card>
          <Card>
            <View className="gap-5">
              <View className="w-36">
                <ImageField
                  label="Logo"
                  isRequired
                  uri={form.avatarUrl || undefined}
                  onChange={(avatarUrl) => set({ avatarUrl })}
                  error={shown.avatarUrl}
                />
              </View>
              <ImageField
                label="Cover photo"
                ratio={16 / 9}
                uri={form.coverImageUrl || undefined}
                onChange={(coverImageUrl) => set({ coverImageUrl })}
                hint="The big picture at the top of your page. You can add it later."
              />
            </View>
          </Card>
        </View>
      </KeyboardAwareScreen>
      <View
        className="flex-row gap-3 rounded-t-[32px] bg-white pt-4"
        style={[styles.footer, { paddingHorizontal: side + 4, paddingBottom: insets.bottom + 12 }]}
      >
        <Button
          label={refused ? "Send Again" : "Send Application"}
          icon={ChevronRight}
          isLoading={isSending}
          onPress={() => void send()}
        />
      </View>
      <PlaceWindow
        overlay={place}
        start={form}
        startsAtUser={form.latitude === undefined}
        confirmText="My store is here"
        onPick={(picked) => {
          set(picked);
          place.setIsOpen(false);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  back: { boxShadow: "0 1px 2px rgba(0,0,0,0.05)" },
  content: { paddingTop: 4, paddingBottom: 32 },
  footer: { boxShadow: "0 -4px 20px rgba(0,0,0,0.05)" },
});
