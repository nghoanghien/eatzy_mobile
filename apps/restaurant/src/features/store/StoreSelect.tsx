import React, { useState } from "react";
import { Pressable, Text, View, useWindowDimensions } from "react-native";
import { ScrollView } from "react-native-gesture-handler";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Sheet, Button } from "@repo/ui";

// Own the sheet body height so its heading and scrolling options cannot overlap.
export function StoreSelect({
  label,
  options,
  selectedValue,
  onSelect,
}: {
  label: string;
  options: { label: string; value: string }[];
  selectedValue?: string;
  onSelect: (value: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const sheetHeight = Math.max(1, (height - insets.top - insets.bottom) * 0.7);
  return (
    <View style={{ gap: 8 }}>
      <Text style={{ color: "white" }}>{label}</Text>
      <Pressable
        accessibilityRole="combobox"
        accessibilityLabel={label}
        onPress={() => setOpen(true)}
        style={{
          padding: 16,
          borderWidth: 1,
          borderColor: "#6b7280",
          borderRadius: 12,
        }}
      >
        <Text style={{ color: "white" }}>
          {options.find((item) => item.value === selectedValue)?.label ??
            "Chọn…"}
        </Text>
      </Pressable>
      <Sheet
        visible={open}
        onClose={() => setOpen(false)}
        snapPoints={[sheetHeight]}
        backgroundStyle={{ backgroundColor: "white" }}
      >
        <View
          style={{
            height: Math.max(0, sheetHeight - 32),
            padding: 16,
            gap: 12,
          }}
        >
          <Text style={{ fontSize: 22, fontWeight: "700" }}>{label}</Text>
          <ScrollView
            style={{ flex: 1 }}
            nestedScrollEnabled
            disallowInterruption
            keyboardShouldPersistTaps="handled"
          >
            {options.map((item) => (
              <Pressable
                key={item.value}
                accessibilityRole="radio"
                accessibilityState={{ selected: item.value === selectedValue }}
                onPress={() => {
                  onSelect(item.value);
                  setOpen(false);
                }}
                style={{
                  padding: 16,
                  borderBottomWidth: 1,
                  borderColor: "#e5e7eb",
                }}
              >
                <Text
                  style={{
                    color: "#111827",
                    fontWeight: item.value === selectedValue ? "700" : "400",
                  }}
                >
                  {item.label}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
          <Button variant="secondary" onPress={() => setOpen(false)}>
            Đóng lựa chọn
          </Button>
        </View>
      </Sheet>
    </View>
  );
}
