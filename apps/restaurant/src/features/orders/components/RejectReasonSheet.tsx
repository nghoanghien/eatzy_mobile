import { ScrollView as GestureScrollView } from "react-native-gesture-handler";
import React, { useState } from "react";
import {
  View,
  Text,
  Pressable,
  Keyboard,
  useWindowDimensions,
} from "react-native";
import { Sheet, SheetTextInput, SheetFooter, Button } from "@repo/ui";
import { REJECTION_REASONS } from "../constants/order.constants";
import { KeyboardSheetBody } from "../../device/KeyboardSheetBody";

export function RejectReasonSheet({
  visible,
  orderId,
  onClose,
  onConfirmReject,
}: {
  visible: boolean;
  orderId?: string;
  onClose: () => void;
  onConfirmReject: (reason: string) => void;
}) {
  const [reason, setReason] = useState("");
  const { height } = useWindowDimensions();
  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      snapPoints={["65%", "90%"]}
      android_keyboardInputMode="adjustPan"
      keyboardBlurBehavior="restore"
      backgroundStyle={{ backgroundColor: "#1A1D24" }}
    >
      <KeyboardSheetBody height={Math.max(260, height * 0.65 - 32)}>
        <Text className="text-white font-bold text-xl px-5 py-3">{`#${orderId ?? ""}`}</Text>
        <GestureScrollView
          nestedScrollEnabled
          disallowInterruption
          style={{ flex: 1 }}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ padding: 20, paddingBottom: 180, gap: 12 }}
        >
          <Text className="text-gray-300">
            Chọn hoặc nhập lý do. Đơn chỉ bị từ chối sau khi bạn vuốt xác nhận.
          </Text>
          <SheetTextInput
            value={reason}
            onChangeText={setReason}
            multiline
            placeholder="Nhập lý do từ chối"
            accessibilityLabel="Lý do từ chối"
          />
          <View className="gap-2">
            {REJECTION_REASONS.map((value) => (
              <Pressable
                key={value}
                onPress={() => setReason(value)}
                className="bg-white p-4 rounded-2xl"
              >
                <Text className="text-gray-900">{value}</Text>
              </Pressable>
            ))}
          </View>
        </GestureScrollView>
        <SheetFooter className="bg-white p-4 gap-2">
          <Button
            disabled={!reason.trim()}
            onPress={() => {
              Keyboard.dismiss();
              onConfirmReject(reason.trim());
            }}
          >
            Tiếp tục xác nhận
          </Button>
          <Button variant="secondary" onPress={onClose}>
            Hủy
          </Button>
        </SheetFooter>
      </KeyboardSheetBody>
    </Sheet>
  );
}
export default RejectReasonSheet;
