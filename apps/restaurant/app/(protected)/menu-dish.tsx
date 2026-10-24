import React, { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  ActivityIndicator,
  Switch,
  KeyboardAvoidingView,
  Platform,
  useWindowDimensions,
} from "react-native";
import { ScrollView as GestureScrollView } from "react-native-gesture-handler";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Button, ImageWithFallback, Sheet, SwipeToConfirm } from "@repo/ui";
import { useRestaurantMenu } from "../../src/features/menu/useRestaurantMenu";
import { Field, Failure, panel } from "../../src/features/menu/MenuParts";
import {
  draftFromDish,
  fieldsFromDraft,
  emptyDish,
  type DishDraft,
  type GroupDraft,
} from "../../src/features/menu/dishDraft";
import {
  dishCreateSchema,
  dishUpdateSchema,
} from "../../src/services/restaurant-api/menu";
import { restaurantApi } from "../../src/services/restaurant-api";
import { uncertainWrite } from "../../src/features/menu/writeGate";

export default function MenuDishRoute() {
  const params = useLocalSearchParams<{ id?: string }>();
  const isNew = params.id === "new";
  const id =
    typeof params.id === "string" &&
    /^[1-9]\d*$/.test(params.id) &&
    Number.isSafeInteger(Number(params.id))
      ? Number(params.id)
      : undefined;
  const menu = useRestaurantMenu(id);
  const router = useRouter();
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const sheetHeight = Math.max(1, (height - insets.top - insets.bottom) * 0.55);
  const [draft, setDraft] = useState<DishDraft>(emptyDish);
  const [ready, setReady] = useState(isNew);
  const loaded = useRef(false);
  const sequence = useRef(0);
  const [error, setError] = useState<unknown>();
  const [selecting, setSelecting] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [uncertain, setUncertain] = useState(false);
  useEffect(() => {
    if (!loaded.current && menu.detail.data) {
      try {
        setDraft(draftFromDish(menu.detail.data));
        loaded.current = true;
        setReady(true);
      } catch (cause) {
        setError(cause);
      }
    }
  }, [menu.detail.data]);
  const edit = (patch: Partial<DishDraft>) =>
    setDraft((value) => ({ ...value, ...patch }));
  const changeGroup = (key: string, patch: Partial<GroupDraft>) =>
    setDraft((value) => ({
      ...value,
      groups: value.groups.map((group) =>
        group.key === key ? { ...group, ...patch } : group,
      ),
    }));
  async function save() {
    if (!menu.owner || !ready || menu.pending || uncertain) return;
    setError(undefined);
    try {
      const fields = fieldsFromDraft(draft);
      const create = {
        ...fields,
        restaurant: { id: menu.owner },
        category: { id: draft.categoryId },
      };
      const update = {
        ...fields,
        id,
        restaurantId: menu.owner,
        categoryId: draft.categoryId,
      };
      if (!draft.categoryId) throw Error("Chọn danh mục cho món.");
      const parsed = isNew
        ? dishCreateSchema.safeParse(create)
        : dishUpdateSchema.safeParse(update);
      if (!parsed.success)
        throw Error(
          parsed.error.issues
            .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
            .join("\n"),
        );
      await menu.write(() =>
        isNew
          ? restaurantApi.menu.createDish(dishCreateSchema.parse(create))
          : restaurantApi.menu.updateDish(dishUpdateSchema.parse(update)),
      );
      if (menu.current()) router.back();
    } catch (cause) {
      if (menu.current()) {
        setError(cause);
        if (uncertainWrite(cause)) setUncertain(true);
      }
    }
  }
  async function remove() {
    if (!id || menu.pending) return;
    try {
      await menu.write(() => restaurantApi.menu.deleteDish(id));
      if (menu.current()) router.back();
    } catch (cause) {
      if (menu.current()) {
        setError(cause);
        setDeleting(false);
      }
    }
  }
  const invalid = !isNew && id === undefined;
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#f3f4f6" }}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ padding: 16, paddingBottom: 80, gap: 16 }}
        >
          <Button
            variant="secondary"
            disabled={menu.pending}
            onPress={() => router.back()}
          >
            Quay lại thực đơn
          </Button>
          <Text style={{ fontSize: 26, fontWeight: "800" }}>
            {isNew ? "Thêm món" : "Sửa món"}
          </Text>
          {invalid && <Failure error={new Error("ID món không hợp lệ.")} />}
          {!isNew && menu.detail.isLoading && <ActivityIndicator />}
          {(menu.error || menu.detail.error) && (
            <Failure
              error={menu.error ?? menu.detail.error}
              retry={() => void menu.refresh()}
            />
          )}
          {Boolean(error) && <Failure error={error} />}
          {uncertain && (
            <Text accessibilityRole="alert">
              Quay lại thực đơn và kiểm tra dữ liệu đã lưu trước khi mở lại
              form. Bản nháp hiện tại đã khóa lưu để tránh tạo trùng sau lỗi kết
              nối.
            </Text>
          )}
          {!invalid && ready && (
            <>
              <View style={panel}>
                <Field
                  label="Tên món"
                  value={draft.name}
                  editable={!menu.pending}
                  onChangeText={(name) => edit({ name })}
                />
                <Field
                  label="Mô tả"
                  value={draft.description}
                  multiline
                  editable={!menu.pending}
                  onChangeText={(description) => edit({ description })}
                />
                <Field
                  label="Giá món (VND)"
                  value={draft.price}
                  keyboardType="decimal-pad"
                  editable={!menu.pending}
                  onChangeText={(price) => edit({ price })}
                />
                <Field
                  label="Số lượng tồn kho"
                  value={draft.quantity}
                  keyboardType="number-pad"
                  editable={!menu.pending}
                  onChangeText={(quantity) => edit({ quantity })}
                />
                <Text>
                  Đặt tồn kho bằng 0 để ngừng bán. Nhập số lượng thực tế để bán
                  lại.
                </Text>
                <Button
                  variant="secondary"
                  disabled={menu.pending}
                  onPress={() => setSelecting(true)}
                >
                  {menu.query.data?.categories.find(
                    (item) => item.id === draft.categoryId,
                  )?.name ?? "Chọn danh mục"}
                </Button>
                <Field
                  label="URL ảnh (http/https)"
                  value={draft.imageUrl}
                  autoCapitalize="none"
                  editable={!menu.pending}
                  onChangeText={(imageUrl) => edit({ imageUrl })}
                />
                <View
                  style={{
                    width: 120,
                    height: 120,
                    borderRadius: 12,
                    overflow: "hidden",
                  }}
                >
                  <ImageWithFallback
                    containerClassName="w-full h-full"
                    source={draft.imageUrl || null}
                    placeholderMode="food"
                    style={{ width: 120, height: 120 }}
                  />
                </View>
              </View>
              <Text style={{ fontSize: 20, fontWeight: "700" }}>
                Nhóm tùy chọn
              </Text>
              <Text>
                Để trống giới hạn nếu chưa đặt. Giá 0 và tùy chọn tạm ngưng vẫn
                được giữ khi lưu.
              </Text>
              {draft.groups.map((group, index) => (
                <View key={group.key} style={panel}>
                  <Text style={{ fontWeight: "700" }}>Nhóm {index + 1}</Text>
                  <Field
                    label="Tên nhóm"
                    value={group.name}
                    editable={!menu.pending}
                    onChangeText={(name) => changeGroup(group.key, { name })}
                  />
                  <Field
                    label="Số chọn tối thiểu (có thể bỏ trống)"
                    value={group.min}
                    keyboardType="number-pad"
                    editable={!menu.pending}
                    onChangeText={(min) => changeGroup(group.key, { min })}
                  />
                  <Field
                    label="Số chọn tối đa (có thể bỏ trống)"
                    value={group.max}
                    keyboardType="number-pad"
                    editable={!menu.pending}
                    onChangeText={(max) => changeGroup(group.key, { max })}
                  />
                  {group.options.map((option, optionIndex) => (
                    <View
                      key={option.key}
                      style={{
                        padding: 12,
                        borderWidth: 1,
                        borderColor: "#e5e7eb",
                        borderRadius: 12,
                        gap: 8,
                      }}
                    >
                      <Text>Tùy chọn {optionIndex + 1}</Text>
                      <Field
                        label="Tên tùy chọn"
                        value={option.name}
                        editable={!menu.pending}
                        onChangeText={(name) =>
                          changeGroup(group.key, {
                            options: group.options.map((item) =>
                              item.key === option.key
                                ? { ...item, name }
                                : item,
                            ),
                          })
                        }
                      />
                      <Field
                        label="Giá cộng thêm (VND)"
                        value={option.price}
                        keyboardType="decimal-pad"
                        editable={!menu.pending}
                        onChangeText={(price) =>
                          changeGroup(group.key, {
                            options: group.options.map((item) =>
                              item.key === option.key
                                ? { ...item, price }
                                : item,
                            ),
                          })
                        }
                      />
                      <View
                        style={{
                          flexDirection: "row",
                          alignItems: "center",
                          justifyContent: "space-between",
                        }}
                      >
                        <Text>Đang bán tùy chọn</Text>
                        <Switch
                          accessibilityLabel={`Đang bán ${option.name || "tùy chọn"}`}
                          value={option.available}
                          disabled={menu.pending}
                          onValueChange={(available) =>
                            changeGroup(group.key, {
                              options: group.options.map((item) =>
                                item.key === option.key
                                  ? { ...item, available }
                                  : item,
                              ),
                            })
                          }
                        />
                      </View>
                      <Button
                        variant="secondary"
                        disabled={menu.pending}
                        onPress={() =>
                          changeGroup(group.key, {
                            options: group.options.filter(
                              (item) => item.key !== option.key,
                            ),
                          })
                        }
                      >
                        Bỏ tùy chọn
                      </Button>
                    </View>
                  ))}
                  <Button
                    variant="secondary"
                    disabled={menu.pending}
                    onPress={() =>
                      changeGroup(group.key, {
                        options: [
                          ...group.options,
                          {
                            key: `new-option-${++sequence.current}`,
                            id: null,
                            name: "",
                            price: "0",
                            available: true,
                          },
                        ],
                      })
                    }
                  >
                    Thêm tùy chọn
                  </Button>
                  <Button
                    variant="secondary"
                    disabled={menu.pending}
                    onPress={() =>
                      edit({
                        groups: draft.groups.filter(
                          (item) => item.key !== group.key,
                        ),
                      })
                    }
                  >
                    Bỏ nhóm
                  </Button>
                </View>
              ))}
              <Button
                variant="secondary"
                disabled={menu.pending}
                onPress={() =>
                  edit({
                    groups: [
                      ...draft.groups,
                      {
                        key: `new-group-${++sequence.current}`,
                        id: null,
                        name: "",
                        min: "",
                        max: "",
                        options: [],
                      },
                    ],
                  })
                }
              >
                Thêm nhóm
              </Button>
              <Button
                disabled={
                  menu.pending ||
                  !menu.owner ||
                  Boolean(menu.query.error) ||
                  uncertain
                }
                onPress={() => void save()}
              >
                {menu.pending ? "Đang lưu…" : "Lưu món"}
              </Button>
              {!isNew && (
                <>
                  <Text>
                    Món có lịch sử kho không thể xóa. Đặt tồn kho về 0 để ngừng
                    bán thay cho xóa.
                  </Text>
                  <Button
                    variant="secondary"
                    disabled={menu.pending}
                    onPress={() => {
                      setDeleting(true);
                      setError(undefined);
                    }}
                  >
                    Xóa món
                  </Button>
                </>
              )}
              {deleting && (
                <View style={panel}>
                  <Text>Xóa món “{draft.name}” cùng các tùy chọn?</Text>
                  <SwipeToConfirm
                    key={id}
                    text="Vuốt để xóa món"
                    disabled={menu.pending}
                    isLoading={menu.pending}
                    onComplete={() => void remove()}
                  />
                  <Button
                    variant="secondary"
                    disabled={menu.pending}
                    onPress={() => setDeleting(false)}
                  >
                    Hủy
                  </Button>
                </View>
              )}
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
      <Sheet
        visible={selecting}
        onClose={() => setSelecting(false)}
        snapPoints={[sheetHeight]}
        backgroundStyle={{ backgroundColor: "white" }}
      >
        <View
          style={{
            height: Math.max(0, sheetHeight - 32),
          }}
        >
          <Text style={{ fontSize: 20, fontWeight: "700", padding: 16 }}>
            Chọn danh mục
          </Text>
          <GestureScrollView
            nestedScrollEnabled
            disallowInterruption
            contentContainerStyle={{ padding: 16, gap: 12 }}
          >
            {menu.query.data?.categories.map((category) => (
              <Button
                key={category.id}
                variant="secondary"
                onPress={() => {
                  edit({ categoryId: category.id });
                  setSelecting(false);
                }}
              >
                {category.name}
              </Button>
            ))}
            {menu.query.data?.categories.length === 0 && (
              <Text>Chưa có danh mục. Tạo danh mục trước khi thêm món.</Text>
            )}
          </GestureScrollView>
        </View>
      </Sheet>
    </SafeAreaView>
  );
}
