import React, { useEffect, useRef, useState } from "react";
import { View, Text, ScrollView, ActivityIndicator } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Button, SwipeToConfirm } from "@repo/ui";
import { getErrorMessage } from "@repo/lib";
import { useRestaurantMenu } from "../../src/features/menu/useRestaurantMenu";
import { Field, Failure, panel } from "../../src/features/menu/MenuParts";
import {
  saveCategoryBatch,
  type CategoryDraft,
} from "../../src/features/menu/categoryBatch";
import { categorySchema } from "../../src/services/restaurant-api/menu";
import { restaurantApi } from "../../src/services/restaurant-api";
import { uncertainWrite } from "../../src/features/menu/writeGate";

export default function MenuCategoriesRoute() {
  const menu = useRestaurantMenu();
  const router = useRouter();
  const [drafts, setDrafts] = useState<CategoryDraft[]>([]);
  const [dirty, setDirty] = useState(false);
  const initialized = useRef(false);
  const sequence = useRef(0);
  const [messages, setMessages] = useState<Record<string, string>>({});
  const [error, setError] = useState<unknown>();
  const [deleting, setDeleting] = useState<CategoryDraft>();
  const [uncertain, setUncertain] = useState(false);
  useEffect(() => {
    if (!initialized.current && menu.query.data) {
      setDrafts(
        menu.query.data.categories.map((item) => ({
          ...item,
          key: String(item.id),
        })),
      );
      initialized.current = true;
    }
  }, [menu.query.data]);
  const change = (key: string, patch: Partial<CategoryDraft>) => {
    setDirty(true);
    setDrafts((rows) =>
      rows.map((row) => (row.key === key ? { ...row, ...patch } : row)),
    );
  };
  async function save() {
    if (!menu.owner || menu.pending || uncertain) return;
    const invalid = drafts.find(
      (row) =>
        !categorySchema.safeParse({
          name: row.name,
          displayOrder: row.displayOrder,
        }).success,
    );
    if (invalid) {
      setError(
        new Error(
          "Tên danh mục không được để trống; thứ tự phải là số nguyên không âm.",
        ),
      );
      return;
    }
    setError(undefined);
    setMessages({});
    try {
      const results = await menu.write((guard) =>
        saveCategoryBatch(
          drafts,
          {
            create: (fields) =>
              restaurantApi.menu.createCategory(menu.owner!, fields),
            update: (id, fields) =>
              restaurantApi.menu.updateCategory(menu.owner!, id, fields),
          },
          guard,
        ),
      );
      if (!menu.current()) return;
      // Retain assigned IDs immediately, so a failed sibling cannot duplicate a successful POST.
      setDrafts(
        results.map((result) =>
          result.saved
            ? { ...result.saved, key: result.draft.key }
            : result.draft,
        ),
      );
      setMessages(
        Object.fromEntries(
          results.map((result) => [
            result.draft.key,
            result.saved
              ? "Đã lưu"
              : uncertainWrite(result.error)
                ? "Chưa xác định đã lưu hay chưa. Tải dữ liệu server để kiểm tra trước khi lưu tiếp."
                : `Chưa lưu: ${getErrorMessage(result.error)}`,
          ]),
        ),
      );
      setDirty(results.some((result) => !result.saved));
      setUncertain(results.some((result) => uncertainWrite(result.error)));
    } catch (cause) {
      if (menu.current()) setError(cause);
    }
  }
  async function remove() {
    if (!deleting || menu.pending) return;
    const item = deleting;
    try {
      if (item.id !== undefined)
        await menu.write(() => restaurantApi.menu.deleteCategory(item.id!));
      if (!menu.current()) return;
      setDrafts((rows) => rows.filter((row) => row.key !== item.key));
      setDeleting(undefined);
    } catch (cause) {
      if (menu.current()) {
        setError(cause);
        setDeleting(undefined);
      }
    }
  }
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#f3f4f6" }}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 60 }}
      >
        <Button
          variant="secondary"
          disabled={menu.pending}
          onPress={() => router.back()}
        >
          Quay lại thực đơn
        </Button>
        <Text style={{ fontSize: 26, fontWeight: "800" }}>Danh mục món</Text>
        <Text>
          Mỗi danh mục được lưu riêng. Nếu có lỗi, các dòng đã lưu vẫn được giữ
          lại. Chỉ xóa được danh mục rỗng.
        </Text>
        {menu.isLoading && <ActivityIndicator />}
        {menu.error && (
          <Failure error={menu.error} retry={() => void menu.refresh()} />
        )}
        {Boolean(error) && <Failure error={error} />}
        {uncertain && (
          <View style={panel}>
            <Text>
              Có yêu cầu chưa xác định kết quả. Tải dữ liệu server sẽ thay bản
              nháp hiện tại; kiểm tra các danh mục đã lưu trước khi chỉnh tiếp.
            </Text>
            <Button
              disabled={menu.pending}
              onPress={async () => {
                const result = await menu.query.refetch();
                if (menu.current() && result.data && !result.error) {
                  setDrafts(
                    result.data.categories.map((item) => ({
                      ...item,
                      key: String(item.id),
                    })),
                  );
                  setUncertain(false);
                  setDirty(false);
                  setMessages({});
                }
              }}
            >
              Tải dữ liệu server và thay bản nháp
            </Button>
          </View>
        )}
        {drafts.map((row) => (
          <View key={row.key} style={panel}>
            <Field
              label={`Tên danh mục ${row.id ?? "mới"}`}
              value={row.name}
              editable={!menu.pending}
              onChangeText={(name) => change(row.key, { name })}
            />
            <Field
              label="Thứ tự hiển thị"
              keyboardType="number-pad"
              value={
                row.displayOrder === undefined ? "" : String(row.displayOrder)
              }
              editable={!menu.pending}
              onChangeText={(value) =>
                change(row.key, {
                  displayOrder:
                    value === ""
                      ? undefined
                      : /^\d+$/.test(value)
                        ? Number(value)
                        : NaN,
                })
              }
            />
            {messages[row.key] && (
              <Text accessibilityRole="alert">{messages[row.key]}</Text>
            )}
            <Button
              variant="secondary"
              disabled={menu.pending}
              onPress={() => {
                setError(undefined);
                setDeleting(row);
              }}
            >
              Xóa danh mục
            </Button>
          </View>
        ))}
        {!menu.isLoading && !menu.error && drafts.length === 0 && (
          <Text>Chưa có danh mục.</Text>
        )}
        <Button
          variant="secondary"
          disabled={menu.pending || !initialized.current}
          onPress={() => {
            setDirty(true);
            setDrafts((rows) => [
              ...rows,
              {
                key: `new-${++sequence.current}`,
                name: "",
                displayOrder: rows.length,
              },
            ]);
          }}
        >
          Thêm danh mục
        </Button>
        <Button
          disabled={menu.pending || !dirty || !menu.owner || uncertain}
          onPress={() => void save()}
        >
          {menu.pending ? "Đang lưu…" : "Lưu các danh mục"}
        </Button>
        {deleting && (
          <View style={panel}>
            <Text>Xóa danh mục “{deleting.name}”?</Text>
            <SwipeToConfirm
              key={deleting.key}
              text="Vuốt để xóa"
              disabled={menu.pending}
              isLoading={menu.pending}
              onComplete={() => void remove()}
            />
            <Button
              variant="secondary"
              disabled={menu.pending}
              onPress={() => setDeleting(undefined)}
            >
              Hủy
            </Button>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
