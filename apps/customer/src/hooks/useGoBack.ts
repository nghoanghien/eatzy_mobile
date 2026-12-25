import { useCallback } from "react";
import { useRouter } from "expo-router";

/** Goes back, or to Home when there is no page to return to. */
export function useGoBack() {
  const router = useRouter();
  return useCallback(() => {
    if (router.canGoBack()) router.back();
    else router.dismissTo("/home");
  }, [router]);
}
