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
    { refreshes, success: { title: "Đã cập nhật trạng thái tài khoản" } },
  );
  return ({ id, name, isActive = true }: Account) =>
    confirm({
      title: isActive ? `Khóa tài khoản ${whose}?` : `Mở khóa tài khoản ${whose}?`,
      description: isActive
        ? `${name} sẽ không đăng nhập và sử dụng dịch vụ được cho đến khi được mở khóa.`
        : `${name} sẽ đăng nhập và sử dụng dịch vụ trở lại bình thường.`,
      confirmText: isActive ? "Trượt để khóa" : "Trượt để mở khóa",
      type: isActive ? "danger" : "success",
      onConfirm: async () => {
        await run({ id, isActive: !isActive });
      },
    });
}
