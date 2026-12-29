import { useEffect } from "react";
import { AppState } from "react-native";
import { useQueryClient } from "@tanstack/react-query";

const ME = ["auth", "me"];
const isForbidden = (error: unknown) => (error as { response?: { status?: number } } | null)?.response?.status === 403;

/**
 * Asks again what the admin may do when the server turns something down, and when the app comes back to the front:
 * another admin may have changed it. `SessionGuard` keeps the answer.
 */
export function AccessWatch() {
  const queryClient = useQueryClient();
  useEffect(() => {
    const ask = () => void queryClient.invalidateQueries({ queryKey: ME });
    const stops = [
      queryClient.getQueryCache().subscribe((event) => {
        // Not for the answer to this very question
        const isOther = event.query.queryKey[0] !== ME[0];
        if (event.type === "updated" && event.action.type === "error" && isOther && isForbidden(event.action.error))
          ask();
      }),
      queryClient.getMutationCache().subscribe((event) => {
        if (event.type === "updated" && event.action.type === "error" && isForbidden(event.action.error)) ask();
      }),
    ];
    const app = AppState.addEventListener("change", (state) => state === "active" && ask());
    return () => {
      app.remove();
      for (const stop of stops) stop();
    };
  }, [queryClient]);
  return null;
}
