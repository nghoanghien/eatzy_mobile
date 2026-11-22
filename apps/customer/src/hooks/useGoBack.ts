import { useCallback } from "react";
import { useRouter } from "expo-router";
import { useGoHome } from "./useGoHome";

/** Goes back, or to Home when there is no page to return to. */
export function useGoBack() {
  const router = useRouter();
  const goHome = useGoHome();
  return useCallback(() => {
    if (router.canGoBack()) router.back();
    else goHome();
  }, [router, goHome]);
}
