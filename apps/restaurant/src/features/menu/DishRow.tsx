import React, { memo } from "react";
import { StyleSheet, Text, View, type ViewStyle } from "react-native";
import { ShimmerBox } from "@repo/app-ui";
import { vnd } from "@repo/app-ui/kit";
import { Edit2, ImageWithFallback, MotiView, Package, Pressable, Trash2 } from "@repo/ui";
import type { DishDto } from "@/services/restaurant-api/menu";

export const DISH_HEIGHT = 140;
/** Below each dish. */
export const DISH_GAP = 8;
const TINY = "text-[8px] font-black uppercase leading-[11px] text-gray-400";

interface DishFaceProps {
  photo?: string | null;
  name: string;
  note: string;
  price: number;
  /** On the photo. */
  chip: string;
  /** The chip turns red: not much of it is left. */
  isLow?: boolean;
  /** It goes gray, with these words around its edge instead of the chip. */
  outText?: string;
}

/** The dish card of the web on a phone, without its buttons. */
export function DishFace({ photo, name, note, price, chip, isLow, outText }: DishFaceProps) {
  const dim = outText ? "opacity-60" : "";
  return (
    <>
      <View className="flex-1 flex-row rounded-[40px] bg-white" style={styles.card}>
        <View className="overflow-hidden rounded-l-[40px]" style={styles.photo}>
          <View className="flex-1" style={outText ? styles.gray : undefined}>
            <ImageWithFallback
              source={photo}
              placeholderMode="horizontal"
              containerClassName="h-full w-full"
              contentFit="cover"
            />
          </View>
          {outText ? null : (
            <View
              className={`absolute bottom-3 right-3 flex-row items-center gap-1 rounded-xl border px-2 py-1 ${
                isLow ? "border-white/20 bg-red-600" : "border-white/5 bg-black/40"
              }`}
            >
              <Package size={12} color={isLow ? "#FFFFFF" : "rgba(255,255,255,0.8)"} strokeWidth={2.5} />
              <Text
                className={`text-[10px] leading-[14px] ${isLow ? "font-bold text-white" : "font-semibold text-white/80"}`}
              >
                {chip}
              </Text>
            </View>
          )}
        </View>
        <View className="flex-1 justify-between p-4">
          <View>
            <Text className={`${TINY} mb-1 tracking-widest`}>Dish</Text>
            <Text numberOfLines={1} className={`text-base font-bold leading-5 tracking-tight text-gray-700 ${dim}`}>
              {name}
            </Text>
            <Text numberOfLines={1} className="mt-0.5 text-[10px] font-medium italic text-gray-400 opacity-60">
              {note}
            </Text>
          </View>
          <View className="border-t border-gray-50 pt-2">
            <Text className={`${TINY} tracking-[1.2px] opacity-50`}>Price</Text>
            <Text
              className={`font-anton text-xl font-semibold leading-[28px] tracking-tight text-gray-700 ${dim}`}
              style={styles.price}
            >
              {vnd(price)}
            </Text>
          </View>
        </View>
      </View>
      {outText ? <OutRibbon text={outText} /> : null}
    </>
  );
}

/** A tap on the card does this. */
export const EditMark = () => (
  <View pointerEvents="none" className={BUTTON} style={styles.button}>
    <Edit2 size={16} color="#9CA3AF" />
  </View>
);

interface DishRowProps {
  dish: DishDto;
  onOpen: (dish: DishDto) => void;
  /** Without it the dish cannot be changed, only how many are left. */
  onDelete?: (dish: DishDto) => void;
}

export const DishRow = memo(function DishRow({ dish, onOpen, onDelete }: DishRowProps) {
  // The store may still want to sell it while the kitchen has nothing left to cook it from
  const noIngredients = dish.availabilityQuantity > 0 && dish.cookableQuantity === 0;
  const quantity = Math.min(dish.availabilityQuantity, dish.cookableQuantity ?? Infinity);
  const outText = noIngredients ? "Out of ingredients" : quantity <= 0 ? "Out of stock" : undefined;
  return (
    <Pressable
      onPress={() => onOpen(dish)}
      accessibilityRole="button"
      accessibilityLabel={`${dish.name}, ${vnd(dish.price)}${outText ? `, ${outText.toLowerCase()}` : ""}`}
      className="active:scale-[0.98]"
      style={styles.row}
    >
      <DishFace
        photo={dish.imageUrl}
        name={dish.name}
        note={dish.description || "No description yet"}
        price={dish.price}
        chip={`Quantity: ${quantity}`}
        outText={outText}
      />
      <View className="absolute bottom-3 right-3 flex-row gap-1.5" pointerEvents="box-none">
        <EditMark />
        {onDelete ? (
          <Pressable
            onPress={() => onDelete(dish)}
            hitSlop={4}
            accessibilityRole="button"
            accessibilityLabel={`Delete ${dish.name}`}
            className={`${BUTTON} active:scale-95 active:bg-red-50`}
            style={styles.button}
          >
            <Trash2 size={16} color="#9CA3AF" />
          </Pressable>
        ) : null}
      </View>
    </Pressable>
  );
});

const BUTTON = "h-9 w-9 items-center justify-center rounded-2xl bg-gray-100";

/** Wrapped around the left edge of the card. */
const OutRibbon = ({ text }: { text: string }) => (
  <MotiView
    from={{ opacity: 0, translateX: -25 }}
    animate={{ opacity: 1, translateX: 0 }}
    transition={{ type: "timing", duration: 300 }}
    pointerEvents="none"
    className="absolute -left-2 top-6"
  >
    <View
      className="flex-row items-center gap-2 rounded-r-2xl border-y border-r border-white/20 bg-red-600 py-1.5 pl-4 pr-5"
      style={styles.ribbon}
    >
      <Package size={14} color="#FFFFFF" strokeWidth={3} />
      <Text className="font-anton text-xs font-black uppercase leading-[18px] tracking-widest text-white">{text}</Text>
    </View>
    <View style={styles.fold} />
  </MotiView>
);

export const DishShimmer = () => (
  <View style={styles.row}>
    <View className="flex-1 flex-row rounded-[40px] bg-white" style={styles.card}>
      <View className="overflow-hidden rounded-l-[40px]" style={styles.photo}>
        <ShimmerBox className="h-full w-full" />
      </View>
      <View className="flex-1 justify-between p-4">
        <View className="gap-2">
          <ShimmerBox tone="gray100" className="h-2.5 w-10 rounded-md" />
          <ShimmerBox className="h-4 w-3/4 rounded-md" />
          <ShimmerBox tone="gray100" className="h-2.5 w-1/2 rounded-md" />
        </View>
        <View className="gap-1.5">
          <ShimmerBox tone="gray100" className="h-2 w-8 rounded-md" />
          <ShimmerBox className="h-5 w-20 rounded-md" />
        </View>
      </View>
    </View>
  </View>
);

const styles = StyleSheet.create({
  row: { height: DISH_HEIGHT, marginBottom: DISH_GAP },
  card: { boxShadow: "0 4px 25px rgba(0,0,0,0.08)" },
  photo: { width: 144, height: "100%" },
  gray: { filter: [{ grayscale: 1 }, { brightness: 0.75 }] } as ViewStyle,
  price: { marginBottom: -4 },
  button: { boxShadow: "0 1px 2px rgba(0,0,0,0.05)" },
  ribbon: { boxShadow: "0 10px 15px -3px rgba(0,0,0,0.2)" },
  fold: {
    marginLeft: 1,
    width: 0,
    height: 0,
    borderTopWidth: 8,
    borderTopColor: "#7F1D1D",
    borderLeftWidth: 8,
    borderLeftColor: "transparent",
  },
});
