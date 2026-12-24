import React, { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import {
  AmountField,
  Button,
  Filled,
  ImageField,
  Labelled,
  PickerButton,
  PickerList,
  Segmented,
  SheetBody,
  SheetFrame,
  SheetWaiting,
  TextField,
} from "@repo/app-ui/kit";
import { LayoutGrid, MotiView, Pressable } from "@repo/ui";
import { OptionGroups } from "./OptionGroups";
import { useDishForm, type DishFormProps } from "./useDishForm";

export const STEPS = [-10, -1, 1, 10];

/** Comes up at the tap, with grey shapes in it when its form still has to be built for that dish. */
export function DishSheet({ formKey, ...props }: DishFormProps & { formKey: string }) {
  return (
    <SheetFrame sheet={props.sheet} title={props.dish ? "Edit dish" : "New dish"}>
      <Filled contentKey={formKey} waiting={<SheetWaiting />}>
        <DishFields key={formKey} {...props} />
      </Filled>
    </SheetFrame>
  );
}

function DishFields(props: DishFormProps) {
  const { dish, categories } = props;
  const [part, setPart] = useState<"info" | "options">("info");
  const { draft, set, stock, faults, isChecked, isChanged, isSending, ask } = useDishForm(props, setPart);

  return (
    <SheetBody
      isForm
      footer={
        <Button
          label={!dish ? "Create dish" : isChanged ? "Save changes" : "Saved"}
          disabled={!isChanged}
          isLoading={isSending}
          onPress={ask}
        />
      }
    >
      <Segmented
        segments={[
          { id: "info", label: "Info" },
          {
            id: "options",
            label: "Options",
            count: draft.groups.length,
            badge: { back: "#78C841", front: "#1A1A1A" },
          },
        ]}
        value={part}
        onChange={setPart}
      />
      <MotiView
        key={part}
        from={{ opacity: 0, translateX: part === "info" ? -16 : 16 }}
        animate={{ opacity: 1, translateX: 0 }}
        transition={{ type: "timing", duration: 220 }}
        style={styles.part}
      >
        {part === "options" ? (
          <OptionGroups groups={draft.groups} onChange={(groups) => set({ groups })} isChecked={isChecked} />
        ) : (
          <>
            <ImageField
              label="Photo"
              uri={draft.imageUrl || undefined}
              onChange={(imageUrl) => set({ imageUrl })}
              ratio={16 / 10}
            />
            <TextField
              label="Name"
              isRequired
              value={draft.name}
              onChangeText={(name) => set({ name })}
              placeholder="Broken rice with grilled pork"
              maxLength={120}
              error={faults.name}
            />
            <Labelled label="Category" isRequired error={faults.categoryId}>
              <PickerButton
                isField
                icon={LayoutGrid}
                label="Category"
                value={categories.find(({ id }) => id === draft.categoryId)?.name ?? "Choose"}
              >
                {(close) => (
                  <PickerList
                    options={categories.map(({ id, name }) => ({ value: String(id), label: name }))}
                    value={String(draft.categoryId ?? "")}
                    onChoose={(id) => {
                      set({ categoryId: Number(id) });
                      close();
                    }}
                  />
                )}
              </PickerButton>
            </Labelled>
            <AmountField
              label="Price"
              isRequired
              value={Number(draft.price) || 0}
              onChange={(price) => set({ price: String(price) })}
              error={faults.price}
            />
            <AmountField
              label="Stock"
              unit="left"
              value={stock}
              onChange={(quantity) => set({ quantity: String(quantity) })}
            />
            <View className="-mt-1 flex-row gap-2">
              {STEPS.map((step) => (
                <Pressable
                  key={step}
                  onPress={() => set({ quantity: String(Math.max(0, stock + step)) })}
                  accessibilityRole="button"
                  accessibilityLabel={`${step > 0 ? "Add" : "Take off"} ${Math.abs(step)}`}
                  className={`h-11 flex-1 items-center justify-center rounded-2xl active:scale-95 ${step > 0 ? "bg-lime-100" : "bg-gray-100"}`}
                >
                  <Text className={`text-sm font-bold ${step > 0 ? "text-lime-700" : "text-gray-600"}`}>
                    {step > 0 ? `+${step}` : `−${-step}`}
                  </Text>
                </Pressable>
              ))}
            </View>
            <TextField
              label="Description"
              value={draft.description}
              onChangeText={(description) => set({ description })}
              placeholder="What is in it, and what makes it good"
              multiline
              maxLength={500}
            />
          </>
        )}
      </MotiView>
    </SheetBody>
  );
}

const styles = StyleSheet.create({ part: { gap: 14, paddingHorizontal: 4, paddingTop: 4 } });
