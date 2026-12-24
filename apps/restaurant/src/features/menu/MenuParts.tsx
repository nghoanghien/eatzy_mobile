import React from "react";
import { Text, TextInput, View, type TextInputProps } from "react-native";
import { Button } from "@repo/ui";
import { getErrorMessage } from "@repo/lib";
import { uncertainWrite } from "./writeGate";
export function Field({ label, ...props }: TextInputProps & { label: string }) {
  return (
    <View style={{ gap: 6 }}>
      <Text style={{ color: "#374151", fontWeight: "600" }}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor="#6b7280"
        style={{
          borderWidth: 1,
          borderColor: "#d1d5db",
          borderRadius: 12,
          padding: 12,
          color: "#111827",
          backgroundColor: "white",
          minHeight: 48,
        }}
        {...props}
      />
    </View>
  );
}
export function Failure({
  error,
  retry,
}: {
  error: unknown;
  retry?: () => void;
}) {
  return (
    <View style={{ gap: 8, padding: 16 }}>
      <Text accessibilityRole="alert" style={{ color: "#b91c1c" }}>
        {uncertainWrite(error)
          ? "Chưa xác định kết quả lưu. Đã yêu cầu tải lại; kiểm tra dữ liệu trước khi thao tác tiếp. Không tự gửi lại yêu cầu."
          : getErrorMessage(error)}
      </Text>
      {retry && <Button onPress={retry}>Tải lại</Button>}
    </View>
  );
}
export const panel = {
  backgroundColor: "white",
  borderRadius: 16,
  padding: 16,
  gap: 12,
} as const;
