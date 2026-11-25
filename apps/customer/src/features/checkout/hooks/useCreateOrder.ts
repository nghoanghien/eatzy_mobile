import { useRef } from "react";
import { getErrorMessage, makeUuid } from "@repo/lib";
import { playUiSound } from "@repo/ui";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { orderApi } from "@repo/api";
import { sileo } from "@repo/app-ui";
import { useGoHome } from "@/hooks/useGoHome";
import { Linking } from "react-native";
import { useUIStore } from "@/store/uiStore";
import type { CreateOrderRequest, OrderResponse } from "@repo/types";

interface UseCreateOrderOptions {
  onSuccess?: (order: OrderResponse) => void;
  onError?: (error: Error) => void;
  restaurantName?: string;
  avatarUrl?: string;
}

export function useCreateOrder(options: UseCreateOrderOptions = {}) {
  const queryClient = useQueryClient();
  const goHome = useGoHome();
  // Sent again after a lost answer, it is still the same order: it keeps its key until something about it changes
  const attempt = useRef<{ order: string; key: string } | null>(null);

  const mutation = useMutation({
    mutationFn: async (request: CreateOrderRequest) => {
      const order = JSON.stringify(request);
      if (attempt.current?.order !== order) attempt.current = { order, key: makeUuid() };
      const response = await orderApi.createOrder(request, attempt.current.key);
      if (![200, 201, 202].includes(Number(response.statusCode)) || !response.data) {
        throw new Error(response.message || "Không thể tạo đơn hàng");
      }
      return response.data;
    },
    onSuccess: (data) => {
      if (data.orderStatus === "REJECTED" || data.workflowStatus === "REQUIRES_REVIEW") {
        if (data.orderStatus === "REJECTED") attempt.current = null;
        sileo.error({
          title: "Đơn hàng cần kiểm tra",
          description: data.cancellationReason || `Vui lòng kiểm tra trạng thái đơn #${data.id}.`,
        });
        options.onSuccess?.(data);
        return;
      }
      attempt.current = null;
      // Invalidate cart queries since cart items become order
      queryClient.invalidateQueries({ queryKey: ["carts"] });

      const isUnpaid = data.workflowStatus === "WAITING_PAYMENT";
      const isPending = isUnpaid || data.workflowStatus === "INITIATE_PENDING";
      if (!isPending) playUiSound("success");
      (isPending ? sileo.info : sileo.success)({
        title: options.restaurantName || (isPending ? "Đã tiếp nhận đơn" : "Đặt hàng thành công"),
        description: isPending
          ? `Đã nhận đơn #${data.id}. ${isUnpaid ? "Vui lòng hoàn tất thanh toán." : "Hệ thống đang xử lý đơn."}`
          : `Mã đơn hàng: #ORD-${data.id}`,
        actionType: "order_place",
        avatarUrl: options.avatarUrl,
        onViewOrder: () => {
          useUIStore.getState().setOrdersDrawerOpen(true);
        },
      } as any);

      // If VNPAY payment, redirect to payment URL
      if (data.vnpayPaymentUrl) {
        void Linking.openURL(data.vnpayPaymentUrl);
        return;
      }

      // Redirect to home page after successful order
      goHome();

      options.onSuccess?.(data);
    },
    onError: (error: Error) => {
      sileo.error({
        title: "Lỗi",
        description: getErrorMessage(error, "Có lỗi xảy ra khi đặt hàng"),
      });
      options.onError?.(error);
    },
    meta: { skipGlobalError: true },
  });

  return {
    createOrder: mutation.mutateAsync,
    isCreating: mutation.isPending,
    error: mutation.error,
    isSuccess: mutation.isSuccess,
    data: mutation.data,
  };
}
