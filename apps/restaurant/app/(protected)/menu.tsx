import React, { useState } from "react";
import {
  View,
  Text,
  Pressable,
  ScrollView,
  ActivityIndicator,
  useWindowDimensions,
} from "react-native";
import { ScrollView as GestureScrollView } from "react-native-gesture-handler";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import {
  Button,
  List,
  ImageWithFallback,
  Sheet,
  SheetTextInput,
  SheetFooter,
} from "@repo/ui";
import { formatVnd } from "@repo/lib";
import { RestaurantBottomNav } from "../../src/features/navigation";
import { useRestaurantMenu } from "../../src/features/menu/useRestaurantMenu";
import { Field, Failure } from "../../src/features/menu/MenuParts";
import { restaurantApi } from "../../src/services/restaurant-api";
import type { DishDto } from "../../src/services/restaurant-api/menu";
import { KeyboardSheetBody } from "../../src/features/device/KeyboardSheetBody";

export default function RestaurantMenuRoute() {
  const menu = useRestaurantMenu();
  const router = useRouter();
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const sheetHeight = Math.max(1, (height - insets.top - insets.bottom) * 0.65);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<number>();
  const [stock, setStock] = useState<"all" | "available" | "sold">("all");
  const [selected, setSelected] = useState<DishDto>();
  const [quantity, setQuantity] = useState("");
  const [error, setError] = useState<unknown>();
  const dishes = (menu.query.data?.dishes ?? []).filter(
    (dish) =>
      dish.name
        .toLocaleLowerCase()
        .includes(search.trim().toLocaleLowerCase()) &&
      (!category || dish.category?.id === category) &&
      (stock === "all" ||
        (stock === "available"
          ? dish.availabilityQuantity > 0
          : dish.availabilityQuantity === 0)),
  );
  async function saveStock() {
    if (!selected || !menu.owner || menu.pending) return;
    if (!/^\d+$/.test(quantity) || !Number.isSafeInteger(Number(quantity))) {
      setError(new Error("Tồn kho phải là số nguyên không âm."));
      return;
    }
    setError(undefined);
    try {
      await menu.write(() =>
        restaurantApi.menu.updateDish({
          id: selected.id,
          restaurantId: menu.owner!,
          availabilityQuantity: Number(quantity),
        }),
      );
      if (menu.current()) setSelected(undefined);
    } catch (cause) {
      if (menu.current()) setError(cause);
    }
  }
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#f3f4f6" }}>
      <View style={{ padding: 16, gap: 10 }}>
        <Text style={{ fontSize: 26, fontWeight: "800" }}>Thực đơn</Text>
        <View style={{ flexDirection: "row", gap: 8 }}>
          <Button onPress={() => router.push("/menu-dish?id=new")}>
            Thêm món
          </Button>
          <Button
            variant="secondary"
            onPress={() => router.push("/menu-categories")}
          >
            Danh mục
          </Button>
        </View>
        <Field
          label="Tìm món"
          value={search}
          onChangeText={setSearch}
          placeholder="Tên món ăn"
        />
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8 }}
        >
          {[
            { id: undefined, name: "Tất cả" },
            ...(menu.query.data?.categories ?? []),
          ].map((item) => (
            <Pressable
              key={item.id ?? "all"}
              accessibilityRole="button"
              accessibilityState={{ selected: category === item.id }}
              onPress={() => setCategory(item.id)}
              style={{
                padding: 10,
                borderRadius: 12,
                backgroundColor: category === item.id ? "#bef264" : "white",
              }}
            >
              <Text>{item.name}</Text>
            </Pressable>
          ))}
        </ScrollView>
        <View style={{ flexDirection: "row", gap: 16 }}>
          {(
            [
              ["all", "Tất cả"],
              ["available", "Đang bán"],
              ["sold", "Hết món"],
            ] as const
          ).map(([value, label]) => (
            <Pressable
              key={value}
              accessibilityRole="button"
              accessibilityState={{ selected: stock === value }}
              onPress={() => setStock(value)}
            >
              <Text style={{ fontWeight: stock === value ? "800" : "400" }}>
                {label}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>
      {menu.error && (
        <Failure error={menu.error} retry={() => void menu.refresh()} />
      )}
      {menu.isLoading && (
        <ActivityIndicator accessibilityLabel="Đang tải thực đơn" />
      )}
      <View style={{ flex: 1 }}>
        <List
          data={dishes}
          keyExtractor={(dish) => String(dish.id)}
          estimatedItemSize={170}
          refreshing={menu.query.isRefetching}
          onRefresh={() => void menu.refresh()}
          contentContainerStyle={{ padding: 16, paddingBottom: 120 }}
          ListEmptyComponent={
            <Text>
              {menu.isLoading
                ? "Đang tải…"
                : menu.error
                  ? "Chưa tải được thực đơn."
                  : "Không có món phù hợp."}
            </Text>
          }
          renderItem={({ item: dish }) => (
            <View
              style={{
                backgroundColor: "white",
                padding: 14,
                borderRadius: 16,
                marginBottom: 12,
                gap: 10,
              }}
            >
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Sửa ${dish.name}`}
                onPress={() =>
                  router.push({
                    pathname: "/menu-dish",
                    params: { id: dish.id },
                  })
                }
                style={{ flexDirection: "row", gap: 12 }}
              >
                <View
                  style={{
                    width: 72,
                    height: 72,
                    borderRadius: 12,
                    overflow: "hidden",
                  }}
                >
                  <ImageWithFallback
                    containerClassName="w-full h-full"
                    source={dish.imageUrl || null}
                    placeholderMode="food"
                    style={{ width: 72, height: 72 }}
                  />
                </View>
                <View style={{ flex: 1, gap: 4 }}>
                  <Text style={{ fontSize: 18, fontWeight: "700" }}>
                    {dish.name}
                  </Text>
                  <Text>
                    {formatVnd(dish.price)} · {dish.category?.name}
                  </Text>
                  <Text
                    style={{
                      color:
                        dish.availabilityQuantity > 0 ? "#15803d" : "#b91c1c",
                    }}
                  >
                    {dish.availabilityQuantity > 0
                      ? `Còn ${dish.availabilityQuantity}`
                      : "Hết món · ngừng bán"}
                  </Text>
                </View>
              </Pressable>
              <Button
                variant="secondary"
                disabled={menu.pending}
                onPress={() => {
                  setSelected(dish);
                  setQuantity(String(dish.availabilityQuantity));
                  setError(undefined);
                }}
              >
                Điều chỉnh tồn kho / ngừng bán
              </Button>
            </View>
          )}
        />
      </View>
      <RestaurantBottomNav />
      <Sheet
        visible={Boolean(selected)}
        onClose={() => {
          if (!menu.pending) setSelected(undefined);
        }}
        snapPoints={[sheetHeight]}
        android_keyboardInputMode="adjustPan"
        keyboardBlurBehavior="restore"
        backgroundStyle={{ backgroundColor: "#f3f4f6" }}
      >
        <KeyboardSheetBody height={Math.max(0, sheetHeight - 32)}>
          <Text style={{ fontSize: 20, fontWeight: "700", padding: 16 }}>
            {selected?.name}
          </Text>
          <GestureScrollView
            style={{ flex: 1 }}
            nestedScrollEnabled
            disallowInterruption
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ padding: 16, gap: 12 }}
          >
            <Text>
              Tồn kho bằng 0 sẽ ngừng bán. Nhập số lượng thực tế để bán lại.
            </Text>
            <SheetTextInput
              accessibilityLabel="Tồn kho"
              value={quantity}
              onChangeText={setQuantity}
              keyboardType="number-pad"
              editable={!menu.pending}
            />
            <Button
              variant="secondary"
              disabled={menu.pending}
              onPress={() => setQuantity("0")}
            >
              Đặt về 0
            </Button>
            {Boolean(error) && <Failure error={error} />}
          </GestureScrollView>
          <SheetFooter>
            <Button disabled={menu.pending} onPress={() => void saveStock()}>
              {menu.pending ? "Đang lưu…" : "Lưu tồn kho"}
            </Button>
          </SheetFooter>
        </KeyboardSheetBody>
      </Sheet>
    </SafeAreaView>
  );
}
