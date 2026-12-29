import React, { useState } from "react";
import { ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions } from "react-native";
import { BlurredBackdrop } from "@repo/app-ui";
import { PickerButton, pickImage, thousands } from "@repo/app-ui/kit";
import {
  Camera,
  ChevronDown,
  ImageWithFallback,
  KeyboardAwareScreen,
  LoadingSpinner,
  Overlay,
  Pressable,
  Save,
  Transition,
  useOverlayClosing,
  useOverlayRest,
} from "@repo/ui";
import type { CategoryDto } from "@/services/restaurant-api/menu";
import { OptionsCard } from "./OptionsCard";
import { STEPS } from "./StockSteps";
import { useDishForm, type DishForm, type DishFormProps } from "./useDishForm";

const EDGE = 32;
const GAP = 24;
const MAX_WIDTH = 1400;
/** Of the dish next to its options. */
const LEFT = 0.35;
const LABEL = "mb-2 text-xs font-bold uppercase tracking-wider text-gray-400";

/** The dish and its options next to each other, as on the web. For a tablet. */
export function DishWindow(props: DishFormProps) {
  const { sheet, dish, categories } = props;
  const form = useDishForm(props);
  const window = useWindowDimensions();
  const width = Math.min(MAX_WIDTH, window.width - 2 * EDGE);
  const height = Math.min(window.height - 2 * EDGE, window.height * 0.92);
  const left = Math.round((width - GAP) * LEFT);
  const side = (window.width - width) / 2;
  const place = { top: (window.height - height) / 2, height };
  return (
    <Overlay
      visible={sheet.isOpen}
      name={sheet.name}
      keepMounted={sheet.isPrepared}
      animationType="panel"
      onRequestClose={sheet.close}
    >
      <BlurredBackdrop name={sheet.backdropName} shade="bg-black/60" onPress={sheet.close} />
      <FromSide name={sheet.name} shift={-FAR}>
        <View className={CARD} style={[styles.card, place, { left: side, width: left }]}>
          <DishCard form={form} isNew={!dish} categories={categories} />
        </View>
      </FromSide>
      <FromSide name={sheet.name} shift={FAR}>
        <View className={CARD} style={[styles.card, place, { left: side + left + GAP, right: side }]}>
          <OptionsCard form={form} dishId={dish?.id} onClose={sheet.close} />
        </View>
      </FromSide>
    </Overlay>
  );
}

const CARD = "absolute overflow-hidden rounded-[40px] border border-white/50 bg-[#F7F7F7]";

/** What each card moves by: the dish comes from the left, its options from the right. */
const FAR = 80;

interface FromSideProps {
  name?: string;
  /** Below zero from the left. */
  shift: number;
  children: React.ReactNode;
}

const FromSide = ({ name, shift, children }: FromSideProps) => (
  <Transition
    name={name}
    isOpen={!useOverlayClosing()}
    kind="fade"
    closedOpacity={0}
    shift={shift}
    stiffness={300}
    damping={25}
    // The options are filled in once it has stopped
    onRest={useOverlayRest() ?? undefined}
  >
    <View collapsable={false} pointerEvents="box-none" className="h-full">
      {children}
    </View>
  </Transition>
);

interface DishCardProps {
  form: DishForm;
  isNew: boolean;
  categories: CategoryDto[];
}

function DishCard({ form, isNew, categories }: DishCardProps) {
  const { draft, set, stock, faults, isChanged, isSending, ask } = form;
  const category = <CategoryField form={form} categories={categories} />;
  return (
    <>
      <KeyboardAwareScreen safeBottom={false} bottomOffset={72} contentContainerStyle={styles.fields}>
        {isNew ? category : null}
        <View>
          <Text className={LABEL}>Dish name</Text>
          <TextInput
            value={draft.name}
            onChangeText={(name) => set({ name })}
            placeholder="Name of the dish..."
            placeholderTextColor="#D1D5DB"
            maxLength={120}
            accessibilityLabel="Dish name"
            className={`border-b-2 text-2xl font-bold tracking-tight text-[#1A1A1A] ${faults.name ? "border-red-300" : "border-gray-200"}`}
            style={styles.name}
          />
          <Fault text={faults.name} />
        </View>
        <View>
          <Text className={LABEL}>Description</Text>
          <TextInput
            value={draft.description}
            onChangeText={(description) => set({ description })}
            placeholder="Describe the dish..."
            placeholderTextColor="#9CA3AF"
            multiline
            maxLength={500}
            textAlignVertical="top"
            accessibilityLabel="Description"
            className="rounded-[24px] border border-gray-200 bg-white/50 p-4 text-sm leading-5 text-gray-600"
            style={styles.description}
          />
        </View>
        <View>
          <Text className={LABEL}>Base price</Text>
          <View
            className={`flex-row items-center rounded-[24px] border bg-white px-5 ${faults.price ? "border-red-300" : "border-gray-200"}`}
          >
            <TextInput
              value={Number(draft.price) ? thousands(Number(draft.price)) : ""}
              onChangeText={(text) => set({ price: String(Number(text.replace(/\D/g, "").slice(0, 12))) })}
              placeholder="0"
              placeholderTextColor="#9CA3AF"
              keyboardType="number-pad"
              accessibilityLabel="Base price"
              className="h-[52px] flex-1 text-lg font-bold text-[#1A1A1A]"
              style={styles.flat}
            />
            <Text className="text-sm font-bold text-gray-400">đ</Text>
          </View>
          <Fault text={faults.price} />
        </View>
        <View className="rounded-[28px] border border-gray-100 bg-white p-5" style={styles.stock}>
          <View className="mb-3 flex-row items-center justify-between">
            <Text className="text-xs font-bold uppercase tracking-wider text-gray-400">
              {isNew ? "Starting stock" : "Current stock"}
            </Text>
            <TextInput
              value={String(stock)}
              onChangeText={(text) => set({ quantity: String(Number(text.replace(/\D/g, "").slice(0, 6))) })}
              keyboardType="number-pad"
              selectTextOnFocus
              accessibilityLabel="Stock"
              className="h-9 min-w-[60px] text-right text-xl font-bold text-[#1A1A1A]"
              style={styles.flat}
            />
          </View>
          <View className="flex-row justify-between">
            {[STEPS.slice(0, 2), STEPS.slice(2)].map((steps) => (
              <View key={steps[0]} className="flex-row gap-2">
                {steps.map((step) => (
                  <Pressable
                    key={step}
                    onPress={() => set({ quantity: String(Math.max(0, stock + step)) })}
                    hitSlop={4}
                    accessibilityRole="button"
                    accessibilityLabel={`${step > 0 ? "Add" : "Take off"} ${Math.abs(step)}`}
                    className="h-9 min-w-[40px] items-center justify-center rounded-[13px] bg-gray-100 px-2 active:scale-95 active:bg-gray-200"
                  >
                    <Text className="text-xs font-bold text-gray-600">{step > 0 ? `+${step}` : step}</Text>
                  </Pressable>
                ))}
              </View>
            ))}
          </View>
        </View>
        {isNew ? null : category}
        <Photo uri={draft.imageUrl} onChange={(imageUrl) => set({ imageUrl })} />
      </KeyboardAwareScreen>
      <View className="border-t border-gray-200/60 px-8 pb-8 pt-4">
        <Pressable
          onPress={ask}
          disabled={!isChanged || isSending}
          accessibilityRole="button"
          className={`h-14 flex-row items-center justify-center gap-2 rounded-[20px] active:scale-[0.98] ${
            isChanged ? "bg-primary" : "bg-gray-300"
          }`}
          style={isChanged ? styles.save : undefined}
        >
          {isSending ? <LoadingSpinner size={20} color="#FFFFFF" /> : <Save size={20} color="#FFFFFF" />}
          <Text className="text-base font-bold text-white">
            {isNew ? "Create dish" : isChanged ? "Save changes" : "Saved"}
          </Text>
        </Pressable>
      </View>
    </>
  );
}

const Fault = ({ text }: { text?: string }) =>
  text ? <Text className="mt-1.5 text-xs font-medium text-red-600">{text}</Text> : null;

const CategoryField = ({ form: { draft, set, faults }, categories }: Omit<DishCardProps, "isNew">) => (
  <View>
    <Text className={LABEL}>Category</Text>
    <PickerButton
      icon={ChevronDown}
      label="Category"
      value={categories.find(({ id }) => id === draft.categoryId)?.name ?? "Choose"}
      face={
        <View
          className={`h-[52px] flex-1 flex-row items-center rounded-[24px] border bg-white px-5 ${faults.categoryId ? "border-red-300" : "border-gray-200"}`}
        >
          <Text numberOfLines={1} className="flex-1 text-sm font-bold text-[#1A1A1A]">
            {categories.find(({ id }) => id === draft.categoryId)?.name ?? "Choose"}
          </Text>
          <ChevronDown size={16} color="#9CA3AF" />
        </View>
      }
    >
      {(close) => (
        <ScrollView style={styles.options} nestedScrollEnabled contentContainerClassName="p-2">
          {categories.map(({ id, name }) => {
            const isOn = id === draft.categoryId;
            return (
              <Pressable
                key={id}
                onPress={() => {
                  set({ categoryId: id });
                  close();
                }}
                accessibilityRole="menuitem"
                accessibilityState={{ selected: isOn }}
                className={`h-11 flex-row items-center justify-between rounded-2xl px-4 ${isOn ? "bg-primary/5" : "active:bg-gray-50"}`}
              >
                <Text className={`text-sm font-bold ${isOn ? "text-primary" : "text-gray-600"}`}>{name}</Text>
                {isOn ? <View className="h-1.5 w-1.5 rounded-full bg-primary" /> : null}
              </Pressable>
            );
          })}
        </ScrollView>
      )}
    </PickerButton>
    <Fault text={faults.categoryId} />
  </View>
);

const PHOTO = 16 / 10;

const Photo = ({ uri, onChange }: { uri: string; onChange: (uri: string) => void }) => (
  <Pressable
    onPress={() => void pickImage(PHOTO).then((next) => next && onChange(next))}
    accessibilityRole="button"
    accessibilityLabel={uri ? "Change the photo" : "Add a photo"}
    className="items-center justify-center overflow-hidden rounded-[32px] bg-gray-200 active:scale-[0.99]"
    style={styles.photo}
  >
    {uri ? (
      // Without a fade: it is loaded while it cannot be seen yet, further down in the window
      <ImageWithFallback
        source={uri}
        placeholderMode="horizontal"
        transition={0}
        // Not `absolute inset-0`: the box itself is `relative`, which wins, and it would be nothing high
        containerClassName="h-full w-full"
      />
    ) : (
      <Camera size={40} color="#9CA3AF" />
    )}
    <View className="absolute bottom-3 right-3 flex-row items-center gap-1.5 rounded-xl bg-black/50 px-3 py-2">
      <Camera size={13} color="#FFFFFF" />
      <Text className="text-xs font-bold text-white">{uri ? "Change photo" : "Add photo"}</Text>
    </View>
  </Pressable>
);

const styles = StyleSheet.create({
  card: { boxShadow: "0 25px 50px -12px rgba(0,0,0,0.25)" },
  fields: { padding: 32, gap: 24 },
  name: { height: 52, paddingVertical: 0, paddingHorizontal: 0 },
  description: { height: 92 },
  flat: { paddingVertical: 0 },
  stock: { boxShadow: "0 1px 2px rgba(0,0,0,0.05)" },
  photo: { aspectRatio: PHOTO },
  save: { boxShadow: "0 10px 15px -3px rgba(120,200,65,0.3)" },
  options: { maxHeight: 320 },
});
