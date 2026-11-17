import React, { useState } from "react";
import { Text, View } from "react-native";
import { restaurantApi } from "@repo/api";
import type { RestaurantStatus } from "@repo/types";
import { ImageWithFallback } from "@repo/ui";
import { Avatar } from "@/components/Avatar";
import { Button } from "@/components/Button";
import { Card } from "@/components/Details";
import { ChoiceField, DecimalField, ImageField, TextField } from "@/components/Fields";
import { Pill } from "@/components/Pill";
import { Sheet, type SheetState } from "@/components/Sheet";
import { useAdminMutation } from "@/hooks/useAdminMutation";
import { uploadImage } from "@/shared/images";
import { STORE_OPTIONS, storeStatus } from "@/shared/labels";
import { tellIncomplete } from "@/shared/tell";
import { isStore, type StoreRow } from "./store";

/** The centre of Ho Chi Minh City, until the partner sets the place on the map. */
const DEFAULT_PLACE = { latitude: 10.762622, longitude: 106.660172 };
const STATUSES = STORE_OPTIONS.filter(({ value }) => value !== "REJECTED") as {
  value: RestaurantStatus;
  label: string;
}[];

const valuesOf = (store: StoreRow) =>
  isStore(store)
    ? {
        name: store.name,
        address: store.address ?? "",
        description: store.description ?? "",
        contactPhone: store.contactPhone ?? "",
        status: store.status,
        commissionRate: store.commissionRate ?? 10,
        avatarUrl: store.avatarUrl,
        coverImageUrl: store.coverImageUrl,
        latitude: store.latitude ?? DEFAULT_PLACE.latitude,
        longitude: store.longitude ?? DEFAULT_PLACE.longitude,
      }
    : {
        name: "",
        address: "",
        description: "",
        contactPhone: "",
        status: "OPEN" as RestaurantStatus,
        commissionRate: 10,
        avatarUrl: undefined,
        coverImageUrl: undefined,
        ...DEFAULT_PLACE,
      };

type Values = ReturnType<typeof valuesOf>;

const errorsOf = ({ name, address, contactPhone, commissionRate }: Values) => ({
  name: name.trim() ? undefined : "Nhập tên cửa hàng",
  contactPhone: contactPhone.trim() ? undefined : "Nhập số điện thoại",
  address: address.trim() ? undefined : "Nhập địa chỉ",
  commissionRate: commissionRate >= 0 && commissionRate <= 100 ? undefined : "Từ 0 đến 100",
});

/** New store, or changes to one. The pictures are sent when it is saved. */
export function StoreForm({ sheet, store }: { sheet: SheetState; store: StoreRow }) {
  const [values, setValues] = useState(() => valuesOf(store));
  const [wasTried, setWasTried] = useState(false);
  const isNew = !isStore(store);
  const errors = errorsOf(values);
  const isValid = !Object.values(errors).some(Boolean);
  const set = (change: Partial<Values>) => setValues((now) => ({ ...now, ...change }));

  const { run: save, isPending } = useAdminMutation(
    async (form: Values) => {
      const [avatarUrl, coverImageUrl] = await Promise.all([
        uploadImage(form.avatarUrl, "restaurants"),
        uploadImage(form.coverImageUrl, "restaurants"),
      ]);
      const data = {
        ...form,
        name: form.name.trim(),
        address: form.address.trim(),
        contactPhone: form.contactPhone.trim(),
        avatarUrl,
        coverImageUrl,
      };
      return isNew
        ? restaurantApi.createRestaurant(data)
        : restaurantApi.updateRestaurant({ ...data, id: Number(store.id) });
    },
    {
      refreshes: ["admin-restaurants", "admin-dashboard"],
      success: { title: isNew ? "Đã tạo cửa hàng" : "Đã lưu cửa hàng", description: values.name },
    },
  );

  const submit = async () => {
    setWasTried(true);
    if (!isValid) return tellIncomplete();
    if (await save(values)) sheet.close();
  };
  const shown = wasTried ? errors : ({} as Partial<typeof errors>);

  return (
    <Sheet
      sheet={sheet}
      title={isNew ? "Thêm cửa hàng" : "Sửa cửa hàng"}
      note={isNew ? "Đối tác mới của Eatzy" : `Mã #${store.id}`}
      isForm
      footer={
        <>
          <Button look="plain" label="Hủy" isWide={false} onPress={sheet.close} />
          <Button label={isNew ? "Tạo cửa hàng" : "Lưu thay đổi"} isLoading={isPending} onPress={() => void submit()} />
        </>
      }
    >
      <View className="overflow-hidden rounded-[28px] bg-white">
        <View className="h-28 bg-gray-100">
          <ImageWithFallback
            source={values.coverImageUrl}
            placeholderMode="horizontal"
            containerClassName="w-full h-full"
          />
        </View>
        <View className="flex-row items-center gap-3 p-4">
          <Avatar name={values.name || "Cửa hàng"} uri={values.avatarUrl} />
          <View className="flex-1 gap-1.5">
            <Text numberOfLines={1} className="text-base font-bold text-[#1A1A1A]">
              {values.name || "Tên cửa hàng"}
            </Text>
            <Pill {...storeStatus(values.status)} />
          </View>
          <Text className="font-anton text-xl leading-[30px] text-[#1A1A1A]">{values.commissionRate}%</Text>
        </View>
      </View>

      <Card title="Trạng thái">
        <ChoiceField
          label="Cửa hàng đang"
          options={STATUSES}
          value={values.status}
          onChange={(status) => set({ status })}
        />
      </Card>
      <Card title="Thông tin cơ bản">
        <View className="gap-5">
          <TextField
            label="Tên cửa hàng"
            isRequired
            value={values.name}
            onChangeText={(name) => set({ name })}
            placeholder="Ví dụ: Cơm Tấm Ba Ghiền"
            error={shown.name}
          />
          <TextField
            label="Số điện thoại"
            isRequired
            value={values.contactPhone}
            onChangeText={(contactPhone) => set({ contactPhone })}
            placeholder="0901234567"
            keyboardType="phone-pad"
            error={shown.contactPhone}
          />
          <DecimalField
            label="Hoa hồng"
            value={values.commissionRate}
            onChange={(commissionRate) => set({ commissionRate })}
            unit="%"
            error={shown.commissionRate}
          />
          <TextField
            label="Địa chỉ"
            isRequired
            value={values.address}
            onChangeText={(address) => set({ address })}
            placeholder="Số nhà, đường, quận, thành phố"
            multiline
            error={shown.address}
          />
          <TextField
            label="Giới thiệu"
            value={values.description}
            onChangeText={(description) => set({ description })}
            placeholder="Món chính, phong cách, câu chuyện của quán"
            multiline
          />
        </View>
      </Card>
      <Card title="Hình ảnh">
        <View className="gap-5">
          <View className="w-36">
            <ImageField label="Logo" uri={values.avatarUrl} onChange={(avatarUrl) => set({ avatarUrl })} />
          </View>
          <ImageField
            label="Ảnh bìa"
            uri={values.coverImageUrl}
            onChange={(coverImageUrl) => set({ coverImageUrl })}
            ratio={16 / 9}
          />
        </View>
      </Card>
    </Sheet>
  );
}
