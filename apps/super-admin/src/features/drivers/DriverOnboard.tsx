import React, { useEffect, useState } from "react";
import { Text, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { driverApi, userApi } from "@repo/api";
import type { CreateDriverProfileDto, DriverProfile, UserDriver } from "@repo/types";
import { ArrowLeft, Check, LoadingSpinner, Pressable, UserSearch } from "@repo/ui";
import { Avatar } from "@/components/Avatar";
import { Button } from "@/components/Button";
import { Card } from "@/components/Details";
import { ChoiceField, SliderField, TextField } from "@/components/Fields";
import { Sheet, type SheetState } from "@/components/Sheet";
import { useAdminMutation } from "@/hooks/useAdminMutation";
import { vnd } from "@/shared/format";
import { contains } from "@/shared/query";
import { COD_STEP, MAX_COD, VEHICLE_TYPES } from "./driver";

const TYPING_MS = 500;
const SHORTEST = 2;

/** What the backend takes when a profile is created, more than the type of the shared package names. */
type NewDriver = CreateDriverProfileDto &
  Pick<DriverProfile, "status"> & { vehicleType: string; vehicleLicensePlate: string };

/** Makes a driver out of an account: first the account, then the vehicle. */
export function DriverOnboard({ sheet }: { sheet: SheetState }) {
  const [text, setText] = useState("");
  const [wanted, setWanted] = useState("");
  const [user, setUser] = useState<UserDriver | null>(null);
  const [isLast, setIsLast] = useState(false);
  const [vehicleType, setVehicleType] = useState(VEHICLE_TYPES[0]!.value);
  const [plate, setPlate] = useState("");
  const [codLimit, setCodLimit] = useState(2_000_000);

  useEffect(() => {
    const timer = setTimeout(() => setWanted(text.trim()), TYPING_MS);
    return () => clearTimeout(timer);
  }, [text]);

  const found = useQuery({
    queryKey: ["admin-user-search", wanted],
    queryFn: async () => {
      const { data } = await userApi.getAllUsers({ filter: contains(["name", "email"], wanted), size: 5 });
      return (data?.result ?? []) as UserDriver[];
    },
    enabled: wanted.length >= SHORTEST,
  });
  const { run: create, isPending } = useAdminMutation((data: NewDriver) => driverApi.createDriverProfile(data), {
    refreshes: ["admin-drivers"],
    success: { title: "Đã thêm tài xế", description: user?.name },
  });

  const submit = async () => {
    if (!user) return;
    const isCreated = await create({
      userId: user.id,
      vehicleType,
      vehicleLicensePlate: plate.trim(),
      codLimit,
      status: "OFFLINE",
    });
    if (isCreated) sheet.close();
  };

  return (
    <Sheet
      sheet={sheet}
      title="Thêm tài xế"
      note={isLast ? "Bước 2 / 2 · Phương tiện và hạn mức" : "Bước 1 / 2 · Chọn tài khoản"}
      isForm
      footer={
        isLast ? (
          <>
            <Button look="plain" label="Quay lại" icon={ArrowLeft} isWide={false} onPress={() => setIsLast(false)} />
            <Button label="Tạo hồ sơ" isLoading={isPending} disabled={!plate.trim()} onPress={() => void submit()} />
          </>
        ) : (
          <>
            <Button look="plain" label="Hủy" isWide={false} onPress={sheet.close} />
            <Button label="Tiếp tục" disabled={!user} onPress={() => setIsLast(true)} />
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
        <Card title="Phương tiện và hạn mức">
          <View className="gap-5">
            <ChoiceField label="Loại xe" options={VEHICLE_TYPES} value={vehicleType} onChange={setVehicleType} />
            <TextField
              label="Biển số"
              isRequired
              value={plate}
              onChangeText={setPlate}
              placeholder="59X1-123.45"
              autoCapitalize="characters"
            />
            <SliderField
              label="Hạn mức COD"
              value={codLimit}
              onChange={setCodLimit}
              max={MAX_COD}
              step={COD_STEP}
              format={vnd}
              hint="Tổng tiền thu hộ tối đa mà tài xế được giữ cùng lúc."
            />
          </View>
        </Card>
      ) : (
        <>
          <Card title="Tìm tài khoản">
            <TextField
              label="Tên hoặc email"
              value={text}
              onChangeText={setText}
              placeholder="Nhập ít nhất 2 ký tự"
              autoCapitalize="none"
              autoCorrect={false}
            />
          </Card>
          {found.isFetching ? (
            <View className="items-center py-6">
              <LoadingSpinner size={24} color="#78C841" />
            </View>
          ) : null}
          {(found.data ?? []).map((row) => {
            const isOn = row.id === user?.id;
            return (
              <Pressable
                key={row.id}
                onPress={() => setUser(isOn ? null : row)}
                accessibilityRole="radio"
                accessibilityState={{ checked: isOn }}
                className={`flex-row items-center gap-3 rounded-[24px] border-2 bg-white p-3 active:scale-[0.98] ${
                  isOn ? "border-lime-500" : "border-white"
                }`}
              >
                <Avatar name={row.name} size={46} radius={16} />
                <View className="flex-1">
                  <Text numberOfLines={1} className="text-[15px] font-bold text-gray-900">
                    {row.name}
                  </Text>
                  <Text numberOfLines={1} className="text-xs font-medium text-gray-400">
                    {row.email}
                  </Text>
                </View>
                {isOn ? (
                  <View className="h-7 w-7 items-center justify-center rounded-full bg-lime-500">
                    <Check size={15} color="#FFFFFF" strokeWidth={3} />
                  </View>
                ) : null}
              </Pressable>
            );
          })}
          {found.data?.length === 0 ? (
            <View className="items-center gap-2 py-8">
              <UserSearch size={28} color="#9CA3AF" />
              <Text className="text-sm font-semibold text-gray-400">Không tìm thấy tài khoản nào</Text>
            </View>
          ) : null}
        </>
      )}
    </Sheet>
  );
}
