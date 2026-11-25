import { useQuery } from "@tanstack/react-query";
import { systemConfigApi } from "@repo/api";

const FALLBACK = 80;

/** The share of the delivery fee that the platform keeps, in percent. */
export function useCommissionRate() {
  const { data } = useQuery({
    queryKey: ["system-configs", "DRIVER_COMMISSION_RATE"],
    queryFn: async () => {
      const rate = Number((await systemConfigApi.getConfigByKey("DRIVER_COMMISSION_RATE")).data?.configValue);
      return Number.isFinite(rate) ? rate : FALLBACK;
    },
    staleTime: 3_600_000,
    retry: false,
    meta: { skipGlobalError: true },
  });
  return data ?? FALLBACK;
}
