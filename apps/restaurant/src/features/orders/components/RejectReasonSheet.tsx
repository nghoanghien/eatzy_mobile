import React from "react";
import { View, Text, TouchableOpacity, ScrollView } from "react-native";
import { Sheet, SheetScrollView, SheetFooter, Button, X, ChevronRight, AlertTriangle, useSwipeConfirmation } from "@repo/ui";
import { REJECTION_REASONS } from "../constants/order.constants";

export interface RejectReasonSheetProps {
  visible: boolean;
  orderId?: string;
  onClose: () => void;
  onConfirmReject: (reason: string) => void;
}

export const RejectReasonSheet: React.FC<RejectReasonSheetProps> = ({
  visible,
  orderId,
  onClose,
  onConfirmReject,
}) => {
  const { confirm } = useSwipeConfirmation();

  const handleSelectReason = (reason: string) => {
    confirm({
      title: "Từ chối đơn hàng?",
      description: `Xác nhận từ chối đơn #${orderId} với lý do:\n"${reason}"?`,
      confirmText: "Quẹt để từ chối",
      type: "warning",
      onConfirm: () => {
        onConfirmReject(reason);
        onClose();
      },
    });
  };

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title="Chọn lý do từ chối đơn"
      subtitle={`Đơn hàng #${orderId || ""}`}
      snapPoints={["55%", "85%"]}
      footer={
        <SheetFooter>
          <Button variant="secondary" size="lg" onPress={onClose} className="w-full">
            Hủy bỏ
          </Button>
        </SheetFooter>
      }
    >
      <SheetScrollView className="p-4">
        <View className="mb-3 p-3 bg-red-500/10 border border-red-500/30 rounded-2xl flex-row items-center gap-2.5">
          <AlertTriangle size={18} color="#F87171" />
          <Text className="text-red-300 text-xs font-semibold flex-1">
            Từ chối đơn quá nhiều có thể ảnh hưởng đến tỷ lệ phục vụ và đánh giá của quán.
          </Text>
        </View>

        <View className="bg-dark-card border border-dark-border/80 rounded-3xl overflow-hidden mb-6">
          {REJECTION_REASONS.map((reason, index) => (
            <TouchableOpacity
              key={index}
              activeOpacity={0.7}
              onPress={() => handleSelectReason(reason)}
              className="p-4 border-b border-dark-border/40 flex-row items-center justify-between active:bg-dark-surface"
            >
              <Text className="text-sm font-bold text-gray-200 flex-1 mr-2">
                {reason}
              </Text>
              <ChevronRight size={16} color="#6B7280" />
            </TouchableOpacity>
          ))}
        </View>
      </SheetScrollView>
    </Sheet>
  );
};

export default RejectReasonSheet;
