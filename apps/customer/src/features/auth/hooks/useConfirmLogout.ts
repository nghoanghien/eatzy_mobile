import { useCallback, useRef } from "react";
import { useLoading, useSwipeConfirmation } from "@repo/ui";
import { useLogout } from "./useLogout";

/** Logs out after a swipe that confirms it. */
export function useConfirmLogout() {
  const { confirm } = useSwipeConfirmation();
  const { show } = useLoading();
  const { handleLogout } = useLogout();
  const latest = useRef({ confirm, show, handleLogout });
  latest.current = { confirm, show, handleLogout };
  return useCallback(() => {
    latest.current.confirm({
      title: "Log Out",
      description: "Are you sure you want to log out of the application?",
      confirmText: "Swipe to log out",
      type: "danger",
      onConfirm: async () => {
        latest.current.show();
        latest.current.handleLogout();
      },
    });
  }, []);
}
