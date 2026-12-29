import React, { useEffect, useRef, useState, type PropsWithChildren } from "react";
import { AppState } from "react-native";
import NetInfo from "@react-native-community/netinfo";
import { useQueryClient } from "@tanstack/react-query";
import { useNewOrderAlert, detectNewPendingOrders } from "@repo/hooks";
import { useAppSettingsStore } from "@repo/store";
import { sileo } from "@repo/app-ui";
import { AlertSound } from "@repo/lib";
import { restaurantEvents, restaurantSession, restaurantConfig } from "../../services/restaurant-api";
import { RestaurantSyncCoordinator } from "../../services/restaurant-sync/coordinator";
import type { RestaurantOrderDto } from "../../services/restaurant-api/contracts";
import { useRestaurantSession, useStoreAccess } from "../auth";
import { useRestaurantOrders } from "../orders/hooks/useRestaurantOrders";
import { silenceRestaurantAlerts } from "./alerts";
import { useRestaurantInbox } from "../notifications/useRestaurantInbox";
import {
  arrivalBaseline,
  cookingArrivals,
  cookingBaseline,
  pendingArrivals,
} from "../../services/restaurant-sync/arrivals";

function OrderAlerts({ orders, active }: { orders: RestaurantOrderDto[]; active: boolean }) {
  const baseline = useRef(arrivalBaseline(orders)).current;
  // Observe first-page arrivals only. Loading an old page, an existing order
  // changing status, or mounting another screen cannot replay its alert.
  const pending = pendingArrivals(orders, baseline, active);
  useNewOrderAlert(pending);
  const initial = useRef(true);
  const seen = useRef(new Set<string | number>());
  useEffect(() => {
    const result = detectNewPendingOrders(pending, seen.current, initial.current);
    initial.current = false;
    seen.current = result.updatedSeenIds;
    if (active && result.hasNewOrders)
      sileo.info({
        title: result.newlyDetectedIds.length === 1 ? "New order!" : `${result.newlyDetectedIds.length} new orders!`,
        description: "Waiting for your confirmation.",
      });
  }, [pending, active]);
  return null;
}

/** The kitchen begins once the counter has confirmed an order. It has nothing to confirm, so this rings once. */
function CookingAlerts({ orders, active }: { orders: RestaurantOrderDto[]; active: boolean }) {
  const seen = useRef(cookingBaseline(orders)).current;
  useEffect(() => {
    const fresh = cookingArrivals(orders, seen);
    fresh.forEach((id) => seen.add(id));
    if (!active || fresh.length === 0) return;
    AlertSound.play("newOrder");
    sileo.info({
      title: fresh.length === 1 ? `Order #${fresh[0]} to cook` : `${fresh.length} orders to cook`,
      description: "It has been confirmed.",
    });
  }, [orders, active, seen]);
  return null;
}

export function RestaurantSyncBoundary({ children }: PropsWithChildren) {
  const { epoch } = useRestaurantSession();
  const client = useQueryClient();
  const { firstPageOrders } = useRestaurantOrders();
  const Alerts = useStoreAccess().may("HANDLE_ORDERS") ? OrderAlerts : CookingAlerts;
  useRestaurantInbox();
  const [active, setActive] = useState(AppState.currentState === "active");
  const [alertsStarted, setAlertsStarted] = useState(false);
  if (__DEV__ && restaurantConfig.isMock)
    Object.assign(globalThis, {
      __EATZY_RESTAURANT_SYNC__: () => ({
        active,
        alertsStarted,
        appState: AppState.currentState,
        firstPageIds: firstPageOrders?.slice(0, 3).map((order) => order.id),
        connection: restaurantEvents.getSnapshot(),
      }),
    });
  const soundEnabled = useAppSettingsStore((state) => state.soundEnabled);
  const soundVolume = useAppSettingsStore((state) => state.soundVolume);
  useEffect(() => {
    if (active && firstPageOrders) setAlertsStarted(true);
  }, [active, firstPageOrders]);
  useEffect(() => {
    if (!soundEnabled || soundVolume === 0) AlertSound.stopAll();
    return () => AlertSound.stopAll();
  }, [soundEnabled, soundVolume]);
  useEffect(() => {
    let foreground = AppState.currentState === "active";
    let online = true;
    const controller = new RestaurantSyncCoordinator(
      restaurantEvents,
      async () => {
        if (restaurantSession.getSnapshot().epoch !== epoch) return;
        await client.invalidateQueries({
          predicate: (query) =>
            query.queryKey[0] === "auth-restaurant" &&
            query.queryKey[1] === epoch &&
            query.queryKey.some((part) => ["kitchen", "inbox", "my-restaurant", "access"].includes(String(part))),
        });
      },
      silenceRestaurantAlerts,
    );
    controller.setEnvironment(foreground, online);
    controller.start();
    const app = AppState.addEventListener("change", (state) => {
      foreground = state === "active";
      setActive(foreground);
      controller.setEnvironment(foreground, online);
    });
    const net = NetInfo.addEventListener((state) => {
      online = state.isConnected !== false && state.isInternetReachable !== false;
      controller.setEnvironment(foreground, online);
    });
    return () => {
      app.remove();
      net();
      controller.stop();
    };
  }, [client, epoch]);
  return (
    <>
      {alertsStarted && firstPageOrders && <Alerts orders={firstPageOrders} active={active} />}
      {children}
    </>
  );
}
