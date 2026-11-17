import React from "react";
import { Text, View } from "react-native";
import type { DriverProfile } from "@repo/types";
import { Bike, Building2, CreditCard, IdCard, Mail, MapPin, Pencil, Phone, ShieldCheck, User } from "@repo/ui";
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
      title="Hồ sơ tài xế"
      note={`Mã đối tác #${driver.id}`}
      footer={
        <>
          <Button look="plain" label="Đóng" onPress={sheet.close} />
          <Button
            label="Kiểm duyệt"
            icon={Pencil}
            onPress={() => {
              sheet.close();
              onEdit(driver);
            }}
          />
        </>
      }
    >
      <View className="items-center rounded-[28px] bg-white p-6">
        <Avatar name={user.name} uri={driver.profile_photo} size={96} radius={34} />
        <Text className="mt-3 text-center font-anton text-2xl leading-[34px] text-[#1A1A1A]">{user.name}</Text>
        <View className="mt-2 flex-row flex-wrap justify-center gap-2">
          <Pill {...driverStatus(driver.status)} />
          <Pill {...accountState(user.isActive)} />
        </View>
        <View className="mt-5 flex-row gap-3">
          <Figure label="Đánh giá" value={`${(driver.averageRating ?? 0).toFixed(1).replace(".", ",")} ★`} />
          <Figure label="Chuyến đã chạy" value={thousands(driver.completedTrips ?? 0)} />
        </View>
      </View>

      <Card title="Hồ sơ pháp lý">
        <View className="gap-3">
          {COMPLIANCE.map((document) => (
            <View key={document.status} className="flex-row items-center justify-between gap-3">
              <Text className="flex-1 text-sm font-semibold text-gray-700">{document.label}</Text>
              <Pill {...documentStatus(statusOf(driver, document))} />
            </View>
          ))}
        </View>
      </Card>

      <Card title="Năng lực tài chính">
        <View className="flex-row gap-3">
          <Figure label="Hạn mức nhận COD" value={vnd(driver.codLimit)} tone="bg-lime-50" />
          <Figure label="Mã số thuế" value={driver.tax_code || "--"} />
        </View>
      </Card>

      <Card title="Thông tin nhận tiền">
        <InfoRow icon={Building2} label="Ngân hàng" value={driver.bank_name} />
        <InfoRow icon={MapPin} label="Chi nhánh" value={driver.bank_branch} />
        <InfoRow icon={User} label="Chủ tài khoản" value={driver.bank_account_holder} />
        <InfoRow icon={CreditCard} label="Số tài khoản" value={driver.bank_account_number} canCopy />
      </Card>

      <Card title="Phương tiện">
        <InfoRow icon={Bike} label="Biển số" value={driver.vehicle_license_plate} canCopy />
        <View className="mt-2 flex-row gap-3">
          <Figure label="Hãng" value={driver.vehicle_brand || "--"} />
          <Figure label="Dòng xe" value={driver.vehicle_model || "--"} />
        </View>
        <View className="mt-3 flex-row gap-3">
          <Figure label="Năm" value={driver.vehicle_year ? String(driver.vehicle_year) : "--"} />
          <Figure label="Loại" value={vehicleTypeOf(driver.vehicle_type)} />
        </View>
      </Card>

      <Card title="Nhân thân">
        <InfoRow icon={Mail} label="Email" value={user.email} canCopy />
        <InfoRow icon={Phone} label="Số điện thoại" value={user.phoneNumber} canCopy />
        <InfoRow icon={IdCard} label="Số CCCD" value={driver.national_id_number} canCopy />
        <InfoRow icon={IdCard} label="Hạng GPLX" value={driver.driver_license_class} />
      </Card>

      <Note icon={ShieldCheck}>
        Hồ sơ chứa giấy tờ tùy thân. Hãy đối chiếu từng giấy tờ với cơ sở dữ liệu chính thức trước khi duyệt.
      </Note>
    </Sheet>
  );
}
