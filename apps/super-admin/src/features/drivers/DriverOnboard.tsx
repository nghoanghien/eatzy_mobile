import React, { useState } from "react";
import { View } from "react-native";
import { driverApi } from "@repo/api";
import type { CreateDriverProfileDto } from "@repo/types";
import { ArrowRight, Bike } from "@repo/ui";
import { Button, Card, ChoiceField, Sheet, type SheetState, SliderField, TextField, vnd } from "@repo/app-ui/kit";
import { type Account, AccountPicker } from "@/components/AccountPicker";
import { useAdminMutation } from "@/hooks/useAdminMutation";
import { COD_STEP, MAX_COD, VEHICLE_TYPES } from "./driver";

/** Makes a driver out of an account: first the account, then the vehicle. */
export function DriverOnboard({ sheet }: { sheet: SheetState }) {
  const [user, setUser] = useState<Account | null>(null);
  const [isLast, setIsLast] = useState(false);
  const [vehicleType, setVehicleType] = useState(VEHICLE_TYPES[0]!.value);
  const [plate, setPlate] = useState("");
  const [codLimit, setCodLimit] = useState(2_000_000);

  const { run: create, isPending } = useAdminMutation(
    (data: CreateDriverProfileDto) => driverApi.createDriverProfile(data),
    {
      refreshes: ["admin-drivers"],
      success: { title: "Driver added", description: user?.name },
    },
  );

  const submit = async () => {
    if (!user) return;
    const isCreated = await create({
      user: { id: user.id },
      vehicle_type: vehicleType,
      vehicle_license_plate: plate.trim(),
      codLimit,
      status: "OFFLINE",
    });
    if (isCreated) sheet.close();
  };

  return (
    <Sheet
      sheet={sheet}
      title="Add Driver"
      isForm
      footer={
        isLast ? (
          <>
            <Button look="plain" label="Back" isWide={false} onPress={() => setIsLast(false)} />
            <Button
              label="Create profile"
              isLoading={isPending}
              disabled={!plate.trim()}
              onPress={() => void submit()}
            />
          </>
        ) : (
          <>
            <Button label="Continue" icon={ArrowRight} disabled={!user} onPress={() => setIsLast(true)} />
          </>
        )
      }
    >
      <View className="flex-row gap-2">
        {[true, isLast].map((isOn, i) => (
          <View key={i} className={`h-1.5 flex-1 rounded-full ${isOn ? "bg-lime-500" : "bg-gray-200"}`} />
        ))}
      </View>
      {isLast ? (
        <Card title="Vehicle and Limit" icon={Bike}>
          <View className="gap-5">
            <ChoiceField label="Vehicle type" options={VEHICLE_TYPES} value={vehicleType} onChange={setVehicleType} />
            <TextField
              label="License plate"
              isRequired
              value={plate}
              onChangeText={setPlate}
              placeholder="59X1-123.45"
              autoCapitalize="characters"
            />
            <SliderField
              label="COD limit"
              value={codLimit}
              onChange={setCodLimit}
              max={MAX_COD}
              step={COD_STEP}
              format={vnd}
              hint="The most cash the driver may hold at one time."
            />
          </View>
        </Card>
      ) : (
        <AccountPicker title="Find an Account" value={user} onChange={setUser} />
      )}
    </Sheet>
  );
}
