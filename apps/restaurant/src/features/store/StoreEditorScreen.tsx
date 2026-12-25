import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Keyboard,
  ScrollView,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Button, ImageWithFallback, toast } from "@repo/ui";
import type { RestaurantDto } from "../../services/restaurant-api/contracts";
import { Field, Failure, panel } from "../menu/MenuParts";
import { uncertainWrite } from "../menu/writeGate";
import {
  draftFromStore,
  storeDraftDirty,
  storeDraftPatch,
  type StoreDraft,
} from "./draft";
import { useRestaurantStore } from "./useRestaurantStore";
import { useDraftExitGuard } from "./useDraftExitGuard";
import { ScheduleEditor } from "./ScheduleEditor";
import { AddressComposer } from "./AddressComposer";
export function StoreEditorScreen() {
  const store = useRestaurantStore();
  const [base, setBase] = useState<RestaurantDto>(),
    [draft, setDraft] = useState<StoreDraft>();
  const [composer, setComposer] = useState(false),
    [error, setError] = useState<unknown>(),
    [uncertain, setUncertain] = useState(false);
  useEffect(() => {
    if (!base && store.restaurant) {
      setBase(store.restaurant);
      setDraft(draftFromStore(store.restaurant));
    }
  }, [base, store.restaurant]);
  const dirty =
    Boolean(base && draft && storeDraftDirty(base, draft)) || composer;
  const exit = useDraftExitGuard(dirty, store.pending, store.epoch);
  const edit = (patch: Partial<StoreDraft>) =>
    setDraft((value) => (value ? { ...value, ...patch } : value));
  async function save() {
    if (!base || !draft || store.pending || uncertain) return;
    setError(undefined);
    Keyboard.dismiss();
    try {
      const patch = storeDraftPatch(base, draft);
      const saved = await store.save(patch);
      if (store.current()) {
        setBase(saved);
        setDraft(draftFromStore(saved));
        toast.success("Đã lưu và tải lại thông tin quán.");
      }
    } catch (cause) {
      if (store.current()) {
        setError(cause);
        if (uncertainWrite(cause)) setUncertain(true);
      }
    }
  }
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#f3f4f6" }}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: 16, paddingBottom: 80, gap: 16 }}
      >
        <Button
          variant="secondary"
          disabled={store.pending}
          onPress={exit.back}
        >
          Quay lại thông tin quán
        </Button>
        <Text style={{ fontSize: 26, fontWeight: "800" }}>Chỉnh sửa quán</Text>
        {store.isLoading && (
          <ActivityIndicator accessibilityLabel="Đang tải thông tin quán" />
        )}
        {store.error && (
          <Failure error={store.error} retry={() => void store.refetch()} />
        )}
        {Boolean(error) && <Failure error={error} />}
        {base && draft && (
          <>
            <View style={panel}>
              <Field
                label="Tên quán"
                value={draft.name}
                editable={!store.pending && !uncertain}
                onChangeText={(name) => edit({ name })}
              />
              <Field
                label="Mô tả quán"
                value={draft.description}
                multiline
                editable={!store.pending && !uncertain}
                onChangeText={(description) => edit({ description })}
              />
              <Field
                label="Số điện thoại liên hệ"
                value={draft.contactPhone}
                keyboardType="phone-pad"
                editable={!store.pending && !uncertain}
                onChangeText={(contactPhone) => edit({ contactPhone })}
              />
            </View>
            <View style={panel}>
              <Field
                label="Địa chỉ đầy đủ"
                value={draft.address}
                multiline
                editable={!store.pending && !uncertain}
                onChangeText={(address) => edit({ address })}
              />
              <Button
                variant="secondary"
                disabled={store.pending || uncertain || composer}
                onPress={() => setComposer(true)}
              >
                Soạn địa chỉ theo khu vực
              </Button>
              <Text>
                Chỉ nhập tọa độ khi biết vị trí thực tế. Thiếu tọa độ sẽ không
                được thay bằng 0,0.
              </Text>
              <Field
                label="Vĩ độ"
                value={draft.latitude}
                editable={!store.pending && !uncertain}
                onChangeText={(latitude) => edit({ latitude })}
              />
              <Field
                label="Kinh độ"
                value={draft.longitude}
                editable={!store.pending && !uncertain}
                onChangeText={(longitude) => edit({ longitude })}
              />
            </View>
            {composer && (
              <AddressComposer
                onApply={(address) => {
                  edit({ address });
                  setComposer(false);
                }}
                onCancel={() => setComposer(false)}
              />
            )}
            <View style={panel}>
              {(
                [
                  { label: "URL ảnh đại diện", field: "avatarUrl" },
                  { label: "URL ảnh bìa", field: "coverImageUrl" },
                ] as const
              ).map((image) => (
                <View key={image.field} style={{ gap: 10 }}>
                  <Field
                    label={image.label}
                    autoCapitalize="none"
                    value={draft[image.field]}
                    editable={!store.pending && !uncertain}
                    onChangeText={(value) => edit({ [image.field]: value })}
                  />
                  <View
                    style={{
                      height: 120,
                      borderRadius: 12,
                      overflow: "hidden",
                    }}
                  >
                    <ImageWithFallback
                      source={draft[image.field] || null}
                      placeholderMode="food"
                      containerClassName="w-full h-full"
                      style={{ width: "100%", height: 120 }}
                    />
                  </View>
                </View>
              ))}
            </View>
            <ScheduleEditor
              days={draft.days}
              disabled={store.pending || uncertain}
              onChange={(days) => edit({ days })}
            />
            <Button
              disabled={
                !dirty ||
                store.pending ||
                uncertain ||
                composer ||
                Boolean(store.error)
              }
              onPress={() => void save()}
            >
              {store.pending ? "Đang lưu…" : "Lưu thay đổi quán"}
            </Button>
            {uncertain && (
              <View style={panel}>
                <Text>
                  Chưa xác định kết quả lưu. Tải lại sẽ thay toàn bộ bản nháp
                  bằng dữ liệu server; hãy kiểm tra trước khi thao tác tiếp.
                </Text>
                <Button
                  onPress={async () => {
                    const result = await store.refetch();
                    if (store.current() && result.data && !result.error) {
                      setBase(result.data);
                      setDraft(draftFromStore(result.data));
                      setUncertain(false);
                      setError(undefined);
                    }
                  }}
                >
                  Đọc server và thay bản nháp
                </Button>
              </View>
            )}
          </>
        )}
      </ScrollView>
      {exit.overlay}
    </SafeAreaView>
  );
}
