import { useState, useEffect, useCallback, useRef } from "react";
import { Alert } from "react-native";
import * as Location from "expo-location";
import { useDriverStore } from "@repo/store";
import { DriverLocationService } from "../services/DriverLocationService";
import type { DriverLocationMode } from "@repo/config";

export type LocationPermissionState =
  | "undetermined"
  | "granted"
  | "foreground_only"
  | "denied"
  | "blocked";

export interface UseDriverBackgroundLocationResult {
  permissionState: LocationPermissionState;
  showDisclosureModal: boolean;
  isServiceRunning: boolean;
  requestFullPermissions: () => Promise<boolean>;
  handleAcceptDisclosure: () => Promise<void>;
  handleDeclineDisclosure: () => void;
}

/**
 * Hook to manage driver background location permissions, service lifecycle,
 * and prominent disclosure flow.
 *
 * @param hasActiveOrder True when driver is assigned an active order (to/from restaurant/customer)
 */
export function useDriverBackgroundLocation(
  hasActiveOrder: boolean = false
): UseDriverBackgroundLocationResult {
  const {
    isOnline,
    authFailedInBackground,
    clearAuthFailedInBackground,
    setIsOnline,
  } = useDriverStore();

  const [permissionState, setPermissionState] =
    useState<LocationPermissionState>("undetermined");
  const [showDisclosureModal, setShowDisclosureModal] = useState(false);
  const [isServiceRunning, setIsServiceRunning] = useState(false);

  const initialReconciledRef = useRef(false);

  /**
   * Evaluate current native permission statuses.
   */
  const checkPermissions = useCallback(async (): Promise<LocationPermissionState> => {
    try {
      const fg = await Location.getForegroundPermissionsAsync();
      if (!fg.granted) {
        if (!fg.canAskAgain && fg.status === Location.PermissionStatus.DENIED) {
          return "blocked";
        }
        return "denied";
      }

      const bg = await Location.getBackgroundPermissionsAsync();
      if (bg.granted) {
        return "granted";
      }

      if (!bg.canAskAgain && bg.status === Location.PermissionStatus.DENIED) {
        return "blocked";
      }

      return "foreground_only";
    } catch {
      return "denied";
    }
  }, []);

  /**
   * Two-step permission acquisition: Foreground first, then Background.
   */
  const requestFullPermissions = useCallback(async (): Promise<boolean> => {
    try {
      // Step 1: Foreground
      let fg = await Location.getForegroundPermissionsAsync();
      if (!fg.granted) {
        fg = await Location.requestForegroundPermissionsAsync();
        if (!fg.granted) {
          const newState = !fg.canAskAgain ? "blocked" : "denied";
          setPermissionState(newState);
          return false;
        }
      }

      // Step 2: Background
      let bg = await Location.getBackgroundPermissionsAsync();
      if (!bg.granted) {
        bg = await Location.requestBackgroundPermissionsAsync();
        if (!bg.granted) {
          const newState = !bg.canAskAgain ? "blocked" : "foreground_only";
          setPermissionState(newState);
          return false;
        }
      }

      setPermissionState("granted");
      return true;
    } catch (error) {
      console.warn("[useDriverBackgroundLocation] Permission request failed:", error);
      return false;
    }
  }, []);

  /**
   * User tapped "Tôi Hiểu & Đồng Ý" in Prominent Disclosure Dialog.
   */
  const handleAcceptDisclosure = useCallback(async () => {
    setShowDisclosureModal(false);
    const granted = await requestFullPermissions();
    if (granted && isOnline) {
      const mode: DriverLocationMode = hasActiveOrder
        ? "on_delivery"
        : "online_idle";
      await DriverLocationService.start(mode);
      setIsServiceRunning(true);
    }
  }, [requestFullPermissions, isOnline, hasActiveOrder]);

  /**
   * User chose "Để sau (Chỉ dùng khi mở app)".
   * Allows driver to remain Online with foreground-only updates without hard-blocking.
   */
  const handleDeclineDisclosure = useCallback(() => {
    setShowDisclosureModal(false);
  }, []);

  // 1. Startup check & orphan reconciliation
  useEffect(() => {
    async function init() {
      const currentPerm = await checkPermissions();
      setPermissionState(currentPerm);

      // Reconcile native task with persisted online state
      await DriverLocationService.reconcileStartup(isOnline, hasActiveOrder);
      const running = await DriverLocationService.isRunning();
      setIsServiceRunning(running);
      initialReconciledRef.current = true;

      // Handle background auth failure if flag was set while app was suspended
      if (authFailedInBackground) {
        Alert.alert(
          "Phiên làm việc hết hạn",
          "Phiên đăng nhập đã hết hạn trong lúc ứng dụng chạy nền. Vui lòng đăng nhập lại để tiếp tục nhận đơn hàng.",
          [{ text: "Đã hiểu", onPress: clearAuthFailedInBackground }]
        );
      }
    }

    init();
  }, [checkPermissions, isOnline, hasActiveOrder, authFailedInBackground, clearAuthFailedInBackground]);

  // 2. Respond to isOnline toggle
  useEffect(() => {
    if (!initialReconciledRef.current) return;

    async function syncOnlineState() {
      if (isOnline) {
        const perms = await checkPermissions();
        setPermissionState(perms);

        if (perms === "granted") {
          const mode: DriverLocationMode = hasActiveOrder
            ? "on_delivery"
            : "online_idle";
          const started = await DriverLocationService.start(mode);
          setIsServiceRunning(started);
        } else if (perms === "foreground_only" || perms === "undetermined") {
          // Show disclosure dialog to explain background location rationale
          setShowDisclosureModal(true);
        } else if (perms === "blocked") {
          setShowDisclosureModal(true);
        }
      } else {
        // Driver turned offline: stop immediately
        await DriverLocationService.stop();
        setIsServiceRunning(false);
      }
    }

    syncOnlineState();
  }, [isOnline, checkPermissions, hasActiveOrder]);

  // 3. Dynamic mode adjustment when active order state changes
  useEffect(() => {
    if (!isOnline || !isServiceRunning) return;

    const targetMode: DriverLocationMode = hasActiveOrder
      ? "on_delivery"
      : "online_idle";

    DriverLocationService.setMode(targetMode);
  }, [hasActiveOrder, isOnline, isServiceRunning]);

  return {
    permissionState,
    showDisclosureModal,
    isServiceRunning,
    requestFullPermissions,
    handleAcceptDisclosure,
    handleDeclineDisclosure,
  };
}
