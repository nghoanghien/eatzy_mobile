import React, { useCallback, useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { INBOX_KEY } from "@repo/app-ui/inbox";
import { useNavStore } from "@repo/app-ui/kit";
import { SCREEN_AWAKE_TAGS, useScreenAwake } from "@repo/hooks";
import { useDriverLocationUpdate, useOrderNotifications } from "@repo/socket";
import { useDriverStore } from "@repo/store";
import { home } from "@/features/home/homeStore";
import { openTab } from "@/features/navigation/openTab";
import { OfferPopup } from "@/features/orders/OfferPopup";
import { useLiveOrders } from "@/features/orders/useLiveOrders";
import { useUnanswered } from "@/features/orders/useUnanswered";
import { LocationSheet } from "./LocationSheet";
import { useDriverPosition, useFollowPosition } from "./driverPosition";
import { useBackgroundLocation } from "./useBackgroundLocation";
import { STATUS_KEY, useDriverStatus } from "./useDriverStatus";

/** Everything that goes on whichever page is open: the position, the news about orders and the offers. */
export function OnDuty() {
  const client = useQueryClient();
  const { isOnline, isChecking } = useDriverStatus();
  const { active, offer, refresh } = useLiveOrders();
  const activeId = active?.id;

  useFollowPosition();
  useDriverLocationUpdate(isOnline, useDriverPosition);
  const location = useBackgroundLocation(isOnline, !!activeId);
  useScreenAwake(isOnline, SCREEN_AWAKE_TAGS.DRIVER_ONLINE);

  // The task in the background has no other way to know
  const setIsOnline = useDriverStore((s) => s.setIsOnline);
  useEffect(() => {
    if (!isChecking) setIsOnline(isOnline);
  }, [isChecking, isOnline, setIsOnline]);
  // Signed out: the task would take the driver for online until the app is closed
  useEffect(() => () => setIsOnline(false), [setIsOnline]);

  const onNews = useCallback(() => {
    void refresh();
    void client.invalidateQueries({ queryKey: STATUS_KEY });
    void client.invalidateQueries({ queryKey: INBOX_KEY });
  }, [client, refresh]);
  useOrderNotifications(onNews);
  const forgetOffer = useUnanswered(offer, isOnline, onNews);
  const onAnswered = useCallback(() => {
    forgetOffer();
    return refresh();
  }, [forgetOffer, refresh]);

  // An order takes over the first page, and the bar makes room for it
  const holdNav = useNavStore((s) => s.holdNav);
  useEffect(() => {
    if (!activeId) return;
    openTab("home");
    holdNav(true);
    return () => {
      holdNav(false);
      home.setPanelOpen(false);
      // Delivered or cancelled: what it changes is asked for again
      for (const key of ["driver-earnings", "driver-history", "driver-wallet"])
        void client.invalidateQueries({ queryKey: [key] });
    };
  }, [activeId, client, holdNav]);

  return (
    <>
      <OfferPopup offer={offer} onAnswered={onAnswered} />
      <LocationSheet
        isOpen={location.isExplaining}
        isBlocked={location.isBlocked}
        onAgree={location.agree}
        onLater={location.later}
      />
    </>
  );
}
