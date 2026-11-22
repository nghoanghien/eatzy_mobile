import { useQuery } from "@tanstack/react-query";
import { orderApi } from "@repo/api";
import { useAuthStore } from "@repo/store";
import { useCurrentTab } from "@/features/navigation/useCurrentTab";

const FRESH_MS = 5000;

/** The numbers of the whole system, asked for again every five seconds while the page is on screen. */
export function useDashboard() {
  const userId = useAuthStore((s) => s.user?.id);
  const isOnScreen = useCurrentTab() === "dashboard";
  return useQuery({
    queryKey: ["admin-dashboard", userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data } = await orderApi.getAdminDashboard();
      // The days of the charts only mean something in the time of the stores
      if (!data?.stats || data.timezone !== "Asia/Ho_Chi_Minh") throw new Error("The overview data is not valid");
      return data;
    },
    staleTime: FRESH_MS,
    refetchInterval: isOnScreen ? FRESH_MS : false,
  });
}
