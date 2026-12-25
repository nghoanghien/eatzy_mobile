import React, { useState } from "react";
import { Linking, StyleSheet, Text, View } from "react-native";
import { Columns, EmptyState, FadeUp, sileo } from "@repo/app-ui";
import { Button, Sheet, StepperField, TextField, count, type SheetState } from "@repo/app-ui/kit";
import { Clock, Phone, Pressable, SearchX, Truck, type LucideIcon } from "@repo/ui";
import { restaurantApi } from "@/services/restaurant-api";
import type { Supplier } from "@/services/restaurant-api/ops";
import { tellFailure, tellIncomplete } from "@/shared/tell";
import type { StoreOps } from "./useStoreOps";

interface SuppliersViewProps {
  ops: StoreOps;
  search: string;
  onOpen: (supplier: Supplier) => void;
  onAdd: () => void;
}

export function SuppliersView({ ops, search, onOpen, onAdd }: SuppliersViewProps) {
  const { suppliers, items } = ops;
  if (suppliers.length === 0)
    return (
      <EmptyState
        className="py-16"
        icon={Truck}
        title="No suppliers yet"
        description="With their delivery times the advisor knows when you have to order."
        buttonText="Add one"
        onButtonPress={onAdd}
      />
    );
  const wanted = search.toLowerCase();
  const rows = suppliers.filter(({ name }) => name.toLowerCase().includes(wanted));
  return (
    <View className="gap-3">
      <Columns least={320} most={3} stackGap={8}>
        {rows.map((supplier, i) => (
          <FadeUp key={supplier.id} delay={Math.min(i, 6) * 40}>
            <SupplierCard
              supplier={supplier}
              amount={items.filter(({ ingredient }) => ingredient.supplierId === supplier.id).length}
              onOpen={onOpen}
            />
          </FadeUp>
        ))}
      </Columns>
      {rows.length === 0 ? (
        <EmptyState className="py-12" icon={SearchX} title="Nothing found" description="Try another name." />
      ) : null}
    </View>
  );
}

interface SupplierCardProps {
  supplier: Supplier;
  /** Of ingredients that come from here. */
  amount: number;
  onOpen: (supplier: Supplier) => void;
}

const SupplierCard = ({ supplier, amount, onOpen }: SupplierCardProps) => (
  <Pressable
    onPress={() => onOpen(supplier)}
    accessibilityRole="button"
    accessibilityLabel={`Edit ${supplier.name}`}
    className="gap-3.5 rounded-[32px] border border-gray-100/60 bg-white p-5 active:scale-[0.98]"
    style={styles.card}
  >
    <View className="flex-row items-center gap-3">
      <View className="flex-1">
        <Text numberOfLines={1} className="text-base font-bold tracking-tight text-[#1A1A1A]">
          {supplier.name}
        </Text>
        <Text className="mt-0.5 text-[13px] font-medium text-gray-500">{count(amount, "ingredient")}</Text>
      </View>
      {supplier.phone ? (
        <Pressable
          onPress={() =>
            void Linking.openURL(`tel:${supplier.phone.replace(/[^\d+]/g, "")}`).catch(() =>
              sileo.error({ title: "This device cannot call", description: supplier.phone }),
            )
          }
          accessibilityRole="button"
          accessibilityLabel={`Call ${supplier.name}`}
          className="h-11 w-11 items-center justify-center rounded-full bg-lime-500 active:scale-90"
        >
          <Phone size={18} color="#FFFFFF" fill="#FFFFFF" />
        </Pressable>
      ) : null}
    </View>
    <View className="gap-2">
      <Line
        icon={Truck}
        text={
          supplier.leadTimeDays === 0 ? "Delivers the same day" : `Delivers in ${count(supplier.leadTimeDays, "day")}`
        }
      />
      {supplier.orderCutoffTime ? <Line icon={Clock} text={`Order before ${supplier.orderCutoffTime}`} /> : null}
    </View>
    {supplier.note ? (
      <Text className="text-[13px] font-medium leading-[19px] text-gray-500">{supplier.note}</Text>
    ) : null}
  </Pressable>
);

const Line = ({ icon: Icon, text }: { icon: LucideIcon; text: string }) => (
  <View className="flex-row items-center gap-2">
    <Icon size={14} color="#9CA3AF" />
    <Text className="flex-1 text-[13px] font-semibold text-gray-700">{text}</Text>
  </View>
);

interface SupplierSheetProps {
  sheet: SheetState;
  /** None for a new one. */
  supplier?: Supplier;
  ops: StoreOps;
}

const TIME = /^([01]?\d|2[0-3]):?([0-5]\d)$/;

export function SupplierSheet({ sheet, supplier, ops }: SupplierSheetProps) {
  const [name, setName] = useState(supplier?.name ?? "");
  const [phone, setPhone] = useState(supplier?.phone ?? "");
  const [days, setDays] = useState(supplier?.leadTimeDays ?? 1);
  const [until, setUntil] = useState(supplier?.orderCutoffTime ?? "");
  const [note, setNote] = useState(supplier?.note ?? "");
  const [isChecked, setIsChecked] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const time = TIME.exec(until.trim());
  const wrongTime = until.trim() && !time ? "Write it like 16:30." : undefined;

  const save = async () => {
    if (!name.trim() || wrongTime) {
      setIsChecked(true);
      tellIncomplete("Look for the fields in red.");
      return;
    }
    setIsSaving(true);
    try {
      await ops.write(
        () =>
          restaurantApi.ops.saveSupplier({
            id: supplier?.id,
            name,
            phone,
            leadTimeDays: days,
            orderCutoffTime: time ? `${time[1]!.padStart(2, "0")}:${time[2]}` : "",
            note,
          }),
        ["suppliers"],
      );
      sheet.close();
      sileo.success({ title: supplier ? "Supplier saved" : "Supplier added", description: name.trim() });
    } catch (error) {
      tellFailure("Could not save the supplier", error);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Sheet
      sheet={sheet}
      title={supplier ? "Edit supplier" : "New supplier"}
      height="86%"
      isForm
      footer={<Button label={supplier ? "Save changes" : "Add"} isLoading={isSaving} onPress={() => void save()} />}
    >
      <View className="gap-3.5 px-1">
        <TextField
          label="Name"
          isRequired
          value={name}
          onChangeText={setName}
          maxLength={120}
          error={isChecked && !name.trim() ? "Enter a name." : undefined}
        />
        <TextField label="Phone" value={phone} onChangeText={setPhone} keyboardType="phone-pad" maxLength={25} />
        <StepperField
          label="Days until it arrives"
          value={days}
          onChange={setDays}
          max={60}
          hint="0 when it comes the same day."
        />
        <TextField
          label="Order before"
          value={until}
          onChangeText={setUntil}
          placeholder="16:30"
          keyboardType="numbers-and-punctuation"
          maxLength={5}
          error={isChecked ? wrongTime : undefined}
        />
        <TextField label="Note" value={note} onChangeText={setNote} multiline maxLength={300} />
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({ card: { boxShadow: "0 4px 25px rgba(0,0,0,0.03)" } });
