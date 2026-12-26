import React, { useCallback, useEffect } from "react";
import { View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { useLoading } from "@repo/ui";
import { PageHeader } from "@/features/navigation/components/TabletHeader";
import { ReviewPage } from "@/features/orders/components/order-review/ReviewPage";
import { useOrderDetail } from "@/features/orders/hooks/useOrderDetail";
import { useScreenStages } from "@/hooks/useScreenStages";
import { useGoBack } from "@/hooks/useGoBack";

/** The reviews of an order as a page of their own. A phone shows them from the history without it, see `ReviewLayer`. */
export default function OrderReviewPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const orderId = Number(id);
  const goBack = useGoBack();
  const { hide } = useLoading();
  const { order, fetchOrder } = useOrderDetail();
  const stage = useScreenStages(1);
  const refresh = useCallback(async () => {
    if (orderId) await fetchOrder(orderId);
  }, [orderId, fetchOrder]);

  useEffect(() => {
    hide();
    void refresh();
  }, [refresh, hide]);

  return (
    <View className="flex-1">
      <ReviewPage order={order} isBuilt={stage > 0} onBack={goBack} onRefresh={refresh} />
      <PageHeader look="tab" />
    </View>
  );
}
