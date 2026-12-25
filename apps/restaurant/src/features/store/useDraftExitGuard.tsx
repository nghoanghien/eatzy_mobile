import React, { useCallback, useEffect, useRef, useState } from "react";
import { BackHandler, Keyboard, Text, View } from "react-native";
import { Stack, useFocusEffect, useNavigation, useRouter } from "expo-router";
import { Button, SwipeToConfirm } from "@repo/ui";
import { restaurantSession } from "../../services/restaurant-api";
import { DraftExitGuard } from "./exitGuard";
export function useDraftExitGuard(
  dirty: boolean,
  pending: boolean,
  epoch: number,
) {
  const router = useRouter(),
    navigation = useNavigation();
  const current = () => restaurantSession.getSnapshot().epoch === epoch;
  const controller = useRef({ epoch, guard: new DraftExitGuard(current) });
  if (controller.current.epoch !== epoch)
    controller.current = { epoch, guard: new DraftExitGuard(current) };
  const state = useRef({ dirty, pending });
  state.current = { dirty, pending };
  const [confirm, setConfirm] = useState(false);
  const attempt = useCallback((action: () => void) => {
    const result = controller.current.guard.request(
      action,
      state.current.dirty,
      state.current.pending,
    );
    if (result === "confirm") {
      Keyboard.dismiss();
      setConfirm(true);
    }
  }, []);
  useFocusEffect(
    useCallback(() => {
      const listener = BackHandler.addEventListener("hardwareBackPress", () => {
        if (!state.current.dirty && !state.current.pending) return false;
        attempt(() => {
          if (router.canGoBack()) router.back();
          else router.replace("/store");
        });
        return true;
      });
      return () => listener.remove();
    }, [attempt, router]),
  );
  useEffect(
    () =>
      navigation.addListener("beforeRemove", (event) => {
        if (
          !current() ||
          controller.current.guard.allowsExit() ||
          (!state.current.dirty && !state.current.pending)
        )
          return;
        event.preventDefault();
        attempt(() => navigation.dispatch(event.data.action));
      }),
    [navigation, attempt, epoch],
  );
  const back = () =>
    attempt(() => {
      if (router.canGoBack()) router.back();
      else router.replace("/store");
    });
  const overlay = (
    <>
      <Stack.Screen options={{ gestureEnabled: !dirty && !pending }} />
      {confirm && (
        <View
          accessibilityViewIsModal
          style={{
            position: "absolute",
            inset: 0,
            backgroundColor: "rgba(0,0,0,.6)",
            alignItems: "center",
            justifyContent: "center",
            padding: 20,
            zIndex: 100,
          }}
        >
          <View
            style={{
              backgroundColor: "white",
              padding: 20,
              borderRadius: 20,
              width: "100%",
              gap: 16,
            }}
          >
            <Text style={{ fontSize: 22, fontWeight: "700" }}>
              Bỏ thay đổi chưa lưu?
            </Text>
            <Text>Bản nháp sẽ bị bỏ khi rời màn hình.</Text>
            <SwipeToConfirm
              text="Vuốt để bỏ thay đổi"
              disabled={pending}
              onComplete={() => {
                if (controller.current.guard.discard(state.current.pending))
                  setConfirm(false);
              }}
            />
            <Button
              variant="secondary"
              disabled={pending}
              onPress={() => {
                controller.current.guard.cancel();
                setConfirm(false);
              }}
            >
              Tiếp tục chỉnh sửa
            </Button>
          </View>
        </View>
      )}
    </>
  );
  return { back, overlay };
}
