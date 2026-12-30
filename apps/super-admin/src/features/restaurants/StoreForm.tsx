import React, { useState } from "react";
import { Text, View } from "react-native";
import { restaurantApi } from "@repo/api";
import { sileo } from "@repo/app-ui";
import type { Restaurant, RestaurantStatus } from "@repo/types";
import { CircleDot, ImageIcon, ImageWithFallback, Info, Save, UtensilsCrossed } from "@repo/ui";
import {
  Avatar,
  Button,
  Card,
  ChoiceField,
  ChoicesField,
  DecimalField,
  ImageField,
  Pill,
  Sheet,
  type SheetState,
  TextField,
} from "@repo/app-ui/kit";
import { type Account, AccountPicker } from "@/components/AccountPicker";
import { useAdminMutation } from "@/hooks/useAdminMutation";
import { uploadImage } from "@/shared/images";
import { STORE_OPTIONS, storeStatus } from "@/shared/labels";
import { tellIncomplete } from "@/shared/tell";
import { useFoodTypes } from "./foodTypes";
import { OWNERS, isStore, notKept, type StoreRow } from "./store";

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
        typeIds: (store.foodTypes ?? []).map(({ id }) => String(id)),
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
        typeIds: [] as string[],
      };

type Values = ReturnType<typeof valuesOf>;

const errorsOf = ({ name, address, contactPhone, commissionRate }: Values) => ({
  name: name.trim() ? undefined : "Enter the store name",
  contactPhone: contactPhone.trim() ? undefined : "Enter the phone number",
  address: address.trim() ? undefined : "Enter the address",
  commissionRate: commissionRate >= 0 && commissionRate <= 100 ? undefined : "From 0 to 100",
});

/** New store, or changes to one. The pictures are sent when it is saved. */
export function StoreForm({ sheet, store }: { sheet: SheetState; store: StoreRow }) {
  const [values, setValues] = useState(() => valuesOf(store));
  const [owner, setOwner] = useState<Account | null>(null);
  const [wasTried, setWasTried] = useState(false);
  const isNew = !isStore(store);
  const { data: types } = useFoodTypes();
  const errors = { ...errorsOf(values), owner: isNew && !owner ? "Choose the owner of the store" : undefined };
  const isValid = !Object.values(errors).some(Boolean);
  const set = (change: Partial<Values>) => setValues((now) => ({ ...now, ...change }));

  const { run: save, isPending } = useAdminMutation(
    async ({ typeIds, ...form }: Values) => {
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
        restaurantTypes: typeIds.map((id) => ({ id: Number(id) })),
      };
      if (isNew) return restaurantApi.createRestaurant({ ...data, ownerId: owner?.id });
      const { data: saved } = await restaurantApi.updateRestaurant({ ...data, id: Number(store.id) });
      const left = notKept(data, saved as Partial<Restaurant> | undefined);
      if (left.length)
        sileo.warning({
          title: "Not everything was saved",
          description: `The server did not change: ${left.join(", ")}.`,
        });
    },
    {
      refreshes: ["admin-restaurants", "admin-dashboard"],
      success: { title: isNew ? "Store created" : "Store saved", description: values.name },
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
      title={isNew ? "Add Store" : "Edit Store"}
      isForm
      footer={
        <Button
          label={isNew ? "Create store" : "Save changes"}
          icon={Save}
          isLoading={isPending}
          onPress={() => void submit()}
        />
      }
    >
      <View className="overflow-hidden rounded-[32px] bg-white">
        <View className="h-28 bg-gray-100">
          <ImageWithFallback
            source={values.coverImageUrl}
            placeholderMode="horizontal"
            containerClassName="w-full h-full"
          />
        </View>
        <View className="flex-row items-center gap-3 p-4">
          <Avatar isStore uri={values.avatarUrl} />
          <View className="flex-1 gap-1.5">
            <Text numberOfLines={1} className="text-base font-bold text-[#1A1A1A]">
              {values.name || "Store name"}
            </Text>
            <Pill {...storeStatus(values.status)} />
          </View>
          <Text className="font-anton text-xl font-bold leading-[30px] text-lime-600">{values.commissionRate}%</Text>
        </View>
      </View>

      {isNew ? (
        <AccountPicker title="Store Owner" among={OWNERS} value={owner} onChange={setOwner} error={shown.owner} />
      ) : null}
      <Card title="Status" icon={CircleDot}>
        <ChoiceField
          label="The store is"
          options={STATUSES}
          value={values.status}
          onChange={(status) => set({ status })}
        />
      </Card>
      {types?.length ? (
        <Card title="Food Types" icon={UtensilsCrossed}>
          <ChoicesField
            label="Customers find it under"
            options={types.map(({ id, name }) => ({ value: String(id), label: name }))}
            values={values.typeIds}
            onChange={(typeIds) => set({ typeIds })}
            hint={values.typeIds.length ? undefined : "Without one, the store is in no list on the Home page."}
          />
        </Card>
      ) : null}
      <Card title="Basic Info" icon={Info}>
        <View className="gap-5">
          <TextField
            label="Store name"
            isRequired
            value={values.name}
            onChangeText={(name) => set({ name })}
            placeholder="For example: Pizza Corner"
            error={shown.name}
          />
          <TextField
            label="Phone number"
            isRequired
            value={values.contactPhone}
            onChangeText={(contactPhone) => set({ contactPhone })}
            placeholder="0901234567"
            keyboardType="phone-pad"
            error={shown.contactPhone}
          />
          <DecimalField
            label="Commission"
            value={values.commissionRate}
            onChange={(commissionRate) => set({ commissionRate })}
            unit="%"
            error={shown.commissionRate}
          />
          <TextField
            label="Address"
            isRequired
            value={values.address}
            onChangeText={(address) => set({ address })}
            placeholder="Number, street, district, city"
            multiline
            error={shown.address}
          />
          <TextField
            label="About"
            value={values.description}
            onChangeText={(description) => set({ description })}
            placeholder="Main dishes, style, the story of the store"
            multiline
          />
        </View>
      </Card>
      <Card title="Photos" icon={ImageIcon}>
        <View className="gap-5">
          <View className="w-36">
            <ImageField label="Logo" uri={values.avatarUrl} onChange={(avatarUrl) => set({ avatarUrl })} />
          </View>
          <ImageField
            label="Cover photo"
            uri={values.coverImageUrl}
            onChange={(coverImageUrl) => set({ coverImageUrl })}
            ratio={16 / 9}
          />
        </View>
      </Card>
    </Sheet>
  );
}
