import React, { useState, useMemo } from "react";
import { View, Text, TouchableOpacity } from "react-native";
import { Check, Plus, Minus } from "lucide-react-native";
import { Sheet } from "./Sheet";
import { SheetScrollView } from "./SheetScrollView";
import { SheetTextInput } from "./SheetTextInput";
import { SheetFooter } from "./SheetFooter";
import { Button } from "../button";

export interface DishOptionItem {
  id: string | number;
  name: string;
  price: number;
}

export interface DishOptionGroup {
  id: string | number;
  title: string;
  required?: boolean;
  maxSelect?: number;
  options: DishOptionItem[];
}

export interface DishOptionPickerSheetProps {
  visible: boolean;
  onClose: () => void;
  dishName: string;
  basePrice: number;
  groups?: DishOptionGroup[];
  formatVnd?: (val: number) => string;
  onAddToCart: (payload: {
    selectedOptions: DishOptionItem[];
    notes: string;
    quantity: number;
    totalPrice: number;
  }) => void;
}

const DEFAULT_GROUPS: DishOptionGroup[] = [
  {
    id: "size",
    title: "Chọn kích cỡ (Bắt buộc)",
    required: true,
    maxSelect: 1,
    options: [
      { id: "s-regular", name: "Size Vừa (M)", price: 0 },
      { id: "s-large", name: "Size Lớn (L)", price: 8000 },
    ],
  },
  {
    id: "toppings",
    title: "Thêm Topping (Tùy chọn)",
    required: false,
    maxSelect: 4,
    options: [
      { id: "t-pearl", name: "Trân châu hoàng kim", price: 6000 },
      { id: "t-pudding", name: "Pudding trứng béo", price: 8000 },
      { id: "t-aloe", name: "Thạch nha đam tươi", price: 6000 },
    ],
  },
];

export const DishOptionPickerSheet: React.FC<DishOptionPickerSheetProps> = ({
  visible,
  onClose,
  dishName,
  basePrice,
  groups = DEFAULT_GROUPS,
  formatVnd = (val) => `${val.toLocaleString("vi-VN")}đ`,
  onAddToCart,
}) => {
  const [selectedIds, setSelectedIds] = useState<Record<string | number, string | number>>({
    size: "s-regular",
  });
  const [checkedToppings, setCheckedToppings] = useState<string[]>([]);
  const [notes, setNotes] = useState("");
  const [quantity, setQuantity] = useState(1);

  const calculateTotalPrice = useMemo(() => {
    let extra = 0;
    // Size extra
    groups.forEach((g) => {
      if (g.maxSelect === 1) {
        const selId = selectedIds[g.id];
        const opt = g.options.find((o) => o.id === selId);
        if (opt) extra += opt.price;
      }
    });
    // Topping extra
    checkedToppings.forEach((topId) => {
      groups.forEach((g) => {
        const opt = g.options.find((o) => o.id === topId);
        if (opt) extra += opt.price;
      });
    });

    return (basePrice + extra) * quantity;
  }, [basePrice, groups, selectedIds, checkedToppings, quantity]);

  const toggleTopping = (toppingId: string) => {
    setCheckedToppings((prev) =>
      prev.includes(toppingId)
        ? prev.filter((id) => id !== toppingId)
        : [...prev, toppingId]
    );
  };

  const handleConfirm = () => {
    const chosenOptions: DishOptionItem[] = [];
    groups.forEach((g) => {
      g.options.forEach((opt) => {
        if (
          selectedIds[g.id] === opt.id ||
          checkedToppings.includes(String(opt.id))
        ) {
          chosenOptions.push(opt);
        }
      });
    });

    onAddToCart({
      selectedOptions: chosenOptions,
      notes: notes.trim(),
      quantity,
      totalPrice: calculateTotalPrice,
    });
    onClose();
  };

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title={dishName}
      subtitle={`Giá gốc: ${formatVnd(basePrice)}`}
      snapPoints={["70%", "92%"]}
      footer={
        <SheetFooter>
          <View className="flex-row items-center justify-between mb-3">
            <Text className="text-gray-300 font-bold text-sm">Số lượng:</Text>
            <View className="flex-row items-center bg-dark-surface border border-dark-border rounded-full p-1 gap-2">
              <TouchableOpacity
                onPress={() => setQuantity((q) => Math.max(1, q - 1))}
                className="w-8 h-8 rounded-full bg-dark-card border border-dark-border items-center justify-center"
              >
                <Minus size={14} color="#FFFFFF" />
              </TouchableOpacity>
              <Text className="text-white font-extrabold text-base min-w-[24px] text-center">
                {quantity}
              </Text>
              <TouchableOpacity
                onPress={() => setQuantity((q) => q + 1)}
                className="w-8 h-8 rounded-full bg-lime-500 items-center justify-center"
              >
                <Plus size={14} color="#000000" />
              </TouchableOpacity>
            </View>
          </View>
          <Button variant="primary" size="lg" onPress={handleConfirm} className="w-full">
            Thêm vào giỏ • {formatVnd(calculateTotalPrice)}
          </Button>
        </SheetFooter>
      }
    >
      <SheetScrollView className="p-4 gap-5">
        {groups.map((group) => {
          const isSingle = group.maxSelect === 1;
          return (
            <View key={group.id} className="gap-2.5">
              <Text className="text-white font-black text-sm">{group.title}</Text>
              <View className="bg-dark-card border border-dark-border rounded-2xl overflow-hidden divide-y divide-dark-border/40">
                {group.options.map((opt) => {
                  const isChecked = isSingle
                    ? selectedIds[group.id] === opt.id
                    : checkedToppings.includes(String(opt.id));

                  return (
                    <TouchableOpacity
                      key={opt.id}
                      activeOpacity={0.7}
                      onPress={() => {
                        if (isSingle) {
                          setSelectedIds((prev) => ({ ...prev, [group.id]: opt.id }));
                        } else {
                          toggleTopping(String(opt.id));
                        }
                      }}
                      className="p-3.5 flex-row items-center justify-between"
                    >
                      <View className="flex-row items-center gap-3">
                        <View
                          className={`w-5 h-5 rounded-md items-center justify-center border ${
                            isChecked
                              ? "bg-lime-500 border-lime-500"
                              : "border-gray-500 bg-dark-surface"
                          }`}
                        >
                          {isChecked && <Check size={12} color="#000000" />}
                        </View>
                        <Text className="text-white font-medium text-sm">
                          {opt.name}
                        </Text>
                      </View>
                      <Text className="text-gray-400 text-xs font-bold">
                        {opt.price > 0 ? `+${formatVnd(opt.price)}` : "Miễn phí"}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          );
        })}

        {/* Special Instructions with SheetTextInput */}
        <View className="gap-2 mb-6">
          <Text className="text-white font-black text-sm">Ghi chú đặc biệt cho quán</Text>
          <SheetTextInput
            placeholder="VD: Ít đá, không ngọt, xin thêm tương ớt..."
            value={notes}
            onChangeText={setNotes}
            multiline
            numberOfLines={2}
          />
        </View>
      </SheetScrollView>
    </Sheet>
  );
};

export default DishOptionPickerSheet;
