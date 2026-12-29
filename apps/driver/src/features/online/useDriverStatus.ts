import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { driverApi, isMockModeEnabled } from "@repo/api";
import { sileo } from "@repo/app-ui";
import { getErrorMessage } from "@repo/lib";
import { useSocket } from "@repo/socket";
import { useDriverPosition } from "./driverPosition";

export const STATUS_KEY = ["driver-status", "my-status"] as const;
/** The place takes another way than the call that follows it. */
const PLACE_MS = 700;
const ONLINE = ["AVAILABLE", "UNAVAILABLE", "BUSY"];
export const isOnlineStatus = (status?: string) => !!status && ONLINE.includes(status);

/** Whether the driver takes orders at the moment, and the way to change that. */
export function useDriverStatus() {
  const client = useQueryClient();
  const { publish } = useSocket();
  const { data: status, isPending } = useQuery({
    queryKey: STATUS_KEY,
    queryFn: async () => (await driverApi.getMyDriverStatus()).data?.status ?? "OFFLINE",
    staleTime: 60_000,
    meta: { skipGlobalError: true },
  });
  const isOnline = isOnlineStatus(status);

  const { mutateAsync, isPending: isSwitching } = useMutation({
    mutationFn: async (wantsOnline: boolean) => {
      if (!wantsOnline) return (await driverApi.goOffline()).data?.status ?? "OFFLINE";
      // The server wants to know the place first, and looks for orders around it
      const { place } = useDriverPosition.getState();
      if (
        place &&
        !isMockModeEnabled() &&
        publish("/app/driver/location", { ...place, timestamp: new Date().toISOString() })
      )
        await new Promise((done) => setTimeout(done, PLACE_MS));
      return (await driverApi.goOnline()).data?.status ?? "AVAILABLE";
    },
    onSuccess: (next, wantsOnline) => {
      client.setQueryData(STATUS_KEY, next);
      if (wantsOnline) sileo.success({ title: "You are online!", description: "Ready for orders near you." });
      else sileo.info({ title: "You are offline", description: "You will not get any new orders." });
    },
    onError: (error) => {
      sileo.error({ title: "Could not change your status", description: getErrorMessage(error) });
      void client.invalidateQueries({ queryKey: STATUS_KEY });
    },
    meta: { skipGlobalError: true },
  });
  /** Says whether it worked, and never throws. */
  const toggle = () =>
    mutateAsync(!isOnline).then(
      () => true,
      () => false,
    );

  return { status, isOnline, isChecking: isPending, isSwitching, toggle };
}
