import React, { useState, useMemo } from "react";
import { View, Text, TouchableOpacity } from "react-native";
import { Ticket, CheckCircle2 } from "lucide-react-native";
import { Sheet } from "./Sheet";
import { SheetList } from "./SheetList";
import { SheetTextInput } from "./SheetTextInput";
import { SheetFooter } from "./SheetFooter";
import { Button } from "../button";

export interface VoucherItem {
  id: string | number;
  code: string;
  title: string;
  discountDescription: string;
  minOrderAmount?: number;
  expiresAt?: string;
  isAvailable?: boolean;
}

export interface VoucherPickerSheetProps {
  visible: boolean;
  onClose: () => void;
  vouchers?: VoucherItem[];
  selectedVoucherCode?: string;
  onSelectVoucher: (voucher: VoucherItem) => void;
  onApplyCode?: (code: string) => Promise<boolean> | boolean;
}

const DEFAULT_VOUCHERS: VoucherItem[] = [
  {
    id: 1,
    code: "EATZY50",
    title: "Giảm 50% tối đa 30.000đ",
    discountDescription: "Đơn tối thiểu 60.000đ • HSD: Hôm nay",
    minOrderAmount: 60000,
    isAvailable: true,
  },
  {
    id: 2,
    code: "FREESHIP",
    title: "Miễn phí vận chuyển 15.000đ",
    discountDescription: "Đơn tối thiểu 100.000đ • HSD: 3 ngày",
    minOrderAmount: 100000,
    isAvailable: true,
  },
  {
    id: 3,
    code: "BANMOI",
    title: "Mừng bạn mới giảm 40.000đ",
    discountDescription: "Áp dụng cho đơn hàng đầu tiên",
    minOrderAmount: 0,
    isAvailable: true,
  },
];

export const VoucherPickerSheet: React.FC<VoucherPickerSheetProps> = ({
  visible,
  onClose,
  vouchers = DEFAULT_VOUCHERS,
  selectedVoucherCode,
  onSelectVoucher,
  onApplyCode,
}) => {
  const [inputCode, setInputCode] = useState("");
  const [isApplying, setIsApplying] = useState(false);
  const [applyError, setApplyError] = useState<string | null>(null);

  const handleApplyInput = async () => {
    const code = inputCode.trim().toUpperCase();
    if (!code) return;
    setApplyError(null);
    setIsApplying(true);
    try {
      if (onApplyCode) {
        const ok = await onApplyCode(code);
        if (ok) {
          setInputCode("");
          onClose();
        } else {
          setApplyError("Mã voucher không hợp lệ hoặc đã hết lượt dùng.");
        }
      } else {
        const found = vouchers.find((v) => v.code.toUpperCase() === code);
        if (found) {
          onSelectVoucher(found);
          setInputCode("");
          onClose();
        } else {
          setApplyError("Mã voucher không tìm thấy.");
        }
      }
    } catch {
      setApplyError("Không thể áp dụng mã vào lúc này.");
    } finally {
      setIsApplying(false);
    }
  };

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title="Ưu Đãi & Khuyến Mãi"
      subtitle="Chọn hoặc nhập mã giảm giá của bạn"
      snapPoints={["65%", "90%"]}
    >
      <View className="p-4 gap-3">
        {/* Voucher Code Input with SheetTextInput */}
        <View className="flex-row items-center gap-2">
          <View className="flex-1">
            <SheetTextInput
              placeholder="Nhập mã voucher (VD: EATZY50)"
              value={inputCode}
              onChangeText={(text) => {
                setInputCode(text);
                setApplyError(null);
              }}
              autoCapitalize="characters"
              returnKeyType="done"
              onSubmitEditing={handleApplyInput}
            />
          </View>
          <Button
            variant="primary"
            size="md"
            onPress={handleApplyInput}
            disabled={!inputCode.trim() || isApplying}
            isLoading={isApplying}
          >
            Áp dụng
          </Button>
        </View>

        {applyError && (
          <Text className="text-red-400 text-xs px-1 font-medium">{applyError}</Text>
        )}

        <Text className="text-gray-400 text-xs font-bold uppercase tracking-wider mt-2 px-1">
          Mã khả dụng ({vouchers.length})
        </Text>
      </View>

      <SheetList
        data={vouchers}
        keyExtractor={(item: VoucherItem) => String(item.id)}
        estimatedItemSize={80}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 24 }}
        renderItem={({ item }: { item: VoucherItem }) => {
          const isSelected = item.code.toUpperCase() === selectedVoucherCode?.toUpperCase();
          return (
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => {
                onSelectVoucher(item);
                onClose();
              }}
              className={`p-4 mb-3 rounded-2xl border flex-row items-center justify-between ${
                isSelected
                  ? "bg-lime-500/15 border-lime-500"
                  : "bg-dark-card border-dark-border"
              }`}
            >
              <View className="flex-row items-center gap-3.5 flex-1 pr-2">
                <View
                  className={`w-10 h-10 rounded-xl items-center justify-center ${
                    isSelected ? "bg-lime-500" : "bg-dark-surface border border-dark-border"
                  }`}
                >
                  <Ticket size={20} color={isSelected ? "#000000" : "#84CC16"} />
                </View>
                <View className="flex-1">
                  <Text className="text-white font-black text-sm">{item.code}</Text>
                  <Text className="text-lime-400 font-bold text-xs mt-0.5">
                    {item.title}
                  </Text>
                  <Text className="text-gray-400 text-[11px] mt-0.5">
                    {item.discountDescription}
                  </Text>
                </View>
              </View>

              {isSelected ? (
                <CheckCircle2 size={20} color="#84CC16" />
              ) : (
                <View className="px-3 py-1.5 rounded-full bg-dark-surface border border-dark-border">
                  <Text className="text-gray-300 text-xs font-bold">Dùng</Text>
                </View>
              )}
            </TouchableOpacity>
          );
        }}
      />
    </Sheet>
  );
};

export default VoucherPickerSheet;
