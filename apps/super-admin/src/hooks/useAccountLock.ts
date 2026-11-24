import { userApi } from "@repo/api";
import { useSwipeConfirmation } from "@repo/ui";
import { useAdminMutation } from "./useAdminMutation";

interface Account {
  id: number;
  name: string;
  isActive?: boolean;
}

/** Locks or unlocks the account of a customer, a driver or a store owner, after a slide to confirm. */
export function useAccountLock(refreshes: `admin-${string}`[], whose: string) {
  const { confirm } = useSwipeConfirmation();
  const { run } = useAdminMutation(
    ({ id, isActive }: { id: number; isActive: boolean }) => userApi.updateUserStatus(id, isActive),
    { refreshes, success: { title: "Account status updated" } },
  );
  return ({ id, name, isActive = true }: Account) =>
    confirm({
      title: isActive ? `Lock this ${whose} account?` : `Unlock this ${whose} account?`,
      description: isActive
        ? `${name} will not be able to log in or use the service until the account is unlocked.`
        : `${name} will be able to log in and use the service again.`,
      confirmText: isActive ? "Slide to lock" : "Slide to unlock",
      type: isActive ? "danger" : "success",
      onConfirm: async () => {
        await run({ id, isActive: !isActive });
      },
    });
}
