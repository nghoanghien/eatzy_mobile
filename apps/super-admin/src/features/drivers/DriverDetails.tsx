import React from "react";
import { Text, View } from "react-native";
import type { DriverProfile } from "@repo/types";
import {
  Bike,
  Building2,
  CreditCard,
  FileCheck2,
  IdCard,
  Mail,
  MapPin,
  Pencil,
  Phone,
  ShieldCheck,
  User,
  Wallet,
} from "@repo/ui";
import { Avatar } from "@/components/Avatar";
import { Button } from "@/components/Button";
import { Card, Figure, InfoRow, Note } from "@/components/Details";
import { Pill } from "@/components/Pill";
import { Sheet, type SheetState } from "@/components/Sheet";
import { thousands, vnd } from "@/shared/format";
import { accountState, documentStatus, driverStatus } from "@/shared/labels";
import { COMPLIANCE, statusOf, vehicleTypeOf } from "./driver";

interface DriverDetailsProps {
  sheet: SheetState;
  driver: DriverProfile | null;
  onEdit: (driver: DriverProfile) => void;
}

export function DriverDetails({ sheet, driver, onEdit }: DriverDetailsProps) {
  if (!driver) return null;
  const { user } = driver;
  return (
    <Sheet
      sheet={sheet}
      title="Driver Profile"
      footer={
        <Button
          label="Review"
          icon={Pencil}
          onPress={() => {
            sheet.close();
            onEdit(driver);
          }}
        />
      }
    >
      <View className="items-center rounded-[32px] border border-gray-100/50 bg-white p-6">
        <Avatar name={user.name} uri={driver.profile_photo} size={88} radius={44} />
        <Text className="mt-3 text-center font-anton text-2xl font-bold leading-[34px] text-[#1A1A1A]">
          {user.name}
        </Text>
        <View className="mt-2 flex-row flex-wrap justify-center gap-2">
          <Pill {...driverStatus(driver.status)} />
          <Pill {...accountState(user.isActive)} />
        </View>
        <View className="mt-5 flex-row gap-3">
          <Figure label="Rating" value={`${(driver.averageRating ?? 0).toFixed(1)} ★`} />
          <Figure label="Trips" value={thousands(driver.completedTrips ?? 0)} />
        </View>
      </View>

      <Card title="Legal Papers" icon={FileCheck2}>
        <View className="gap-3">
          {COMPLIANCE.map((document) => (
            <View key={document.status} className="flex-row items-center justify-between gap-3">
              <Text className="flex-1 text-sm font-semibold text-gray-700">{document.label}</Text>
              <Pill {...documentStatus(statusOf(driver, document))} />
            </View>
          ))}
        </View>
      </Card>

      <Card title="Financial Capacity" icon={Wallet}>
        <View className="flex-row gap-3">
          <Figure label="COD limit" value={vnd(driver.codLimit)} tone="bg-lime-50" />
          <Figure label="Tax code" value={driver.tax_code || "--"} />
        </View>
      </Card>

      <Card title="Payout Details" icon={CreditCard}>
        <InfoRow icon={Building2} label="Bank" value={driver.bank_name} />
        <InfoRow icon={MapPin} label="Branch" value={driver.bank_branch} />
        <InfoRow icon={User} label="Account holder" value={driver.bank_account_holder} />
        <InfoRow icon={CreditCard} label="Account number" value={driver.bank_account_number} canCopy />
      </Card>

      <Card title="Vehicle" icon={Bike}>
        <InfoRow icon={Bike} label="License plate" value={driver.vehicle_license_plate} canCopy />
        <View className="mt-2 flex-row gap-3">
          <Figure label="Brand" value={driver.vehicle_brand || "--"} />
          <Figure label="Model" value={driver.vehicle_model || "--"} />
        </View>
        <View className="mt-3 flex-row gap-3">
          <Figure label="Year" value={driver.vehicle_year ? String(driver.vehicle_year) : "--"} />
          <Figure label="Type" value={vehicleTypeOf(driver.vehicle_type)} />
        </View>
      </Card>

      <Card title="Identity" icon={User}>
        <InfoRow icon={Mail} label="Email" value={user.email} canCopy />
        <InfoRow icon={Phone} label="Phone number" value={user.phoneNumber} canCopy />
        <InfoRow icon={IdCard} label="ID card number" value={driver.national_id_number} canCopy />
        <InfoRow icon={IdCard} label="License class" value={driver.driver_license_class} />
      </Card>

      <Note icon={ShieldCheck}>Check each paper against official records before you approve it.</Note>
    </Sheet>
  );
}
