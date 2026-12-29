import { useRef } from "react";
import { getErrorMessage, makeUuid } from "@repo/lib";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { orderApi } from "@repo/api";
import { sileo } from "@repo/app-ui";
import { useGoHome } from "@/hooks/useGoHome";
import { Linking } from "react-native";
import { awaitsTransfer } from "@/features/bank-transfer/awaitsTransfer";
import { showPlacedOrder } from "@/features/orders/openOrders";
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
        throw new Error(response.message || "The order could not be created");
      }
      return response.data;
    },
    onSuccess: (data) => {
      if (data.orderStatus === "REJECTED" || data.workflowStatus === "REQUIRES_REVIEW") {
        if (data.orderStatus === "REJECTED") attempt.current = null;
        sileo.error({
          title: "Please check your order",
          description: data.cancellationReason || `Please check the status of order #${data.id}.`,
        });
        options.onSuccess?.(data);
        return;
      }
      attempt.current = null;
      // Invalidate cart queries since cart items become order
      queryClient.invalidateQueries({ queryKey: ["carts"] });

      // The order itself says that it worked, and the QR code of a transfer opens on it; anything else needs words
      showPlacedOrder(data, goHome);
      if (data.workflowStatus === "WAITING_PAYMENT" && !awaitsTransfer(data)) {
        sileo.info({
          title: options.restaurantName || "Order received",
          description: `We got order #${data.id}. Please complete the payment.`,
        });
      }
      if (data.vnpayPaymentUrl) void Linking.openURL(data.vnpayPaymentUrl);

      options.onSuccess?.(data);
    },
    onError: (error: Error) => {
      sileo.error({
        title: "Something went wrong",
        description: getErrorMessage(error, "The order could not be placed"),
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
