import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { driverApi } from "@repo/api";
import { sileo } from "@repo/app-ui";
import { getErrorMessage } from "@repo/lib";

export const STATUS_KEY = ["driver-status", "my-status"] as const;
const ONLINE = ["AVAILABLE", "UNAVAILABLE", "BUSY"];

/** Whether the driver takes orders at the moment, and the way to change that. */
export function useDriverStatus() {
  const client = useQueryClient();
  const { data: status, isPending } = useQuery({
    queryKey: STATUS_KEY,
    queryFn: async () => (await driverApi.getMyDriverStatus()).data?.status ?? "OFFLINE",
    staleTime: 60_000,
    meta: { skipGlobalError: true },
  });
  const isOnline = !!status && ONLINE.includes(status);

  const { mutateAsync, isPending: isSwitching } = useMutation({
    mutationFn: async (wantsOnline: boolean) =>
      (wantsOnline ? await driverApi.goOnline() : await driverApi.goOffline()).data?.status ??
      (wantsOnline ? "AVAILABLE" : "OFFLINE"),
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
