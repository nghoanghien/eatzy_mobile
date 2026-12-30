import React, { useState } from "react";
import { View } from "react-native";
import { restaurantTypeApi } from "@repo/api";
import type { FoodType } from "@repo/types";
import { Save, Trash2, useSwipeConfirmation } from "@repo/ui";
import { Button, Card, Filled, ImageField, SheetBody, TextField } from "@repo/app-ui/kit";
import { useAdminMutation } from "@/hooks/useAdminMutation";
import { uploadImage } from "@/shared/images";
import { tellIncomplete } from "@/shared/tell";
import { isTaken, slugOf } from "./foodTypes";

const REFRESHES = ["admin-food-types", "admin-restaurants"] as const;

interface FoodTypeFormProps {
  /** `null` for a new one. */
  type: FoodType | null;
  types: readonly FoodType[];
  onDone: () => void;
}

/** One list of the Home page: what it is called, and the photo behind it. */
export function FoodTypeForm({ type, types, onDone }: FoodTypeFormProps) {
  const [name, setName] = useState(type?.name ?? "");
  const [image, setImage] = useState(type?.image ?? undefined);
  const [wasTried, setWasTried] = useState(false);
  const { confirm } = useSwipeConfirmation();
  const wanted = name.trim();
  const error = !wanted
    ? "Enter a name"
    : isTaken(types, wanted, type?.id)
      ? "There is a food type with this name already"
      : undefined;

  const { run: save, isPending } = useAdminMutation(
    async () => {
      const data = { name: wanted, image: await uploadImage(image, "restaurantType") };
      // The address of a list stays: only a new one gets it from its name
      return restaurantTypeApi.saveRestaurantType(
        type
          ? { ...data, id: type.id }
          : {
              ...data,
              slug: slugOf(wanted),
              displayOrder: Math.max(0, ...types.map(({ displayOrder }) => displayOrder ?? 0)) + 1,
            },
      );
    },
    {
      refreshes: [...REFRESHES],
      success: { title: type ? "Food type saved" : "Food type added", description: wanted },
    },
  );
  const { run: remove, isPending: isRemoving } = useAdminMutation(
    (id: number) => restaurantTypeApi.deleteRestaurantType(id),
    { refreshes: [...REFRESHES], success: { title: "Food type deleted", description: type?.name } },
  );

  const submit = async () => {
    setWasTried(true);
    if (error) return tellIncomplete(error);
    if (await save(undefined)) onDone();
  };
  const askToRemove = (id: number) =>
    confirm({
      title: "Delete the food type?",
      description: `"${type?.name}" leaves the Home page. Its stores stay, but those with no other type are in no list there until you give them one.`,
      confirmText: "Slide to delete",
      type: "danger",
      onConfirm: async () => {
        if (await remove(id)) onDone();
      },
    });

  return (
    <SheetBody
      isForm
      footer={
        <>
          {type ? (
            <Button
              label="Delete"
              icon={Trash2}
              look="danger"
              isLoading={isRemoving}
              disabled={isPending}
              onPress={() => askToRemove(type.id)}
            />
          ) : null}
          <Button
            label={type ? "Save" : "Add food type"}
            icon={Save}
            isLoading={isPending}
            disabled={isRemoving}
            onPress={() => void submit()}
          />
        </>
      }
    >
      <Filled>
        <Card>
          <View className="gap-5">
            <TextField
              label="Name"
              isRequired
              value={name}
              onChangeText={setName}
              placeholder="For example: Pizza"
              maxLength={60}
              error={wasTried ? error : undefined}
            />
            <View className="w-44">
              <ImageField label="Background photo" uri={image} onChange={setImage} ratio={3 / 4} />
            </View>
          </View>
        </Card>
      </Filled>
    </SheetBody>
  );
}
