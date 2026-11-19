import React, { useState } from "react";
import { Text, View } from "react-native";
import { driverApi, makeDriverProfilePatch } from "@repo/api";
import type { DriverProfile, DriverStatus } from "@repo/types";
import { Bike, CreditCard, IdCard, Save, Settings, ShieldCheck, User, Wallet } from "@repo/ui";
import { Button } from "@/components/Button";
import { Card } from "@/components/Details";
import { ChoiceField, SliderField, StepperField, TextField } from "@/components/Fields";
import { ImageViewer } from "@/components/ImageViewer";
import { Sheet, type SheetState } from "@/components/Sheet";
import { Tabs } from "@/components/Tabs";
import { useAdminMutation } from "@/hooks/useAdminMutation";
import { vnd } from "@/shared/format";
import { DRIVER_OPTIONS } from "@/shared/labels";
import { DocumentControl } from "./DocumentControl";
import { KycReview } from "./KycReview";
import { COD_STEP, DOCUMENTS, MAX_COD, VEHICLE_TYPES } from "./driver";

const PARTS = [
  { id: "identity", label: "Nhân thân", icon: User },
  { id: "vehicle", label: "Phương tiện", icon: Bike },
  { id: "finance", label: "Tài chính", icon: Wallet },
  { id: "system", label: "Hệ thống", icon: ShieldCheck },
] as const;

const STATUSES = DRIVER_OPTIONS as { value: DriverStatus; label: string }[];

/** Everything about a driver that can be checked and changed. Only what was changed is sent. */
export function DriverAudit({ sheet, driver }: { sheet: SheetState; driver: DriverProfile }) {
  const [part, setPart] = useState<(typeof PARTS)[number]["id"]>("identity");
  const [changes, setChanges] = useState<Partial<DriverProfile>>({});
  const [image, setImage] = useState<{ uri: string; label: string } | null>(null);
  const values = { ...driver, ...changes };
  const change = (next: Partial<DriverProfile>) => setChanges((now) => ({ ...now, ...next }));
  const patch = makeDriverProfilePatch(driver, changes);
  const hasChanges = Object.keys(patch).length > 1;

  const { run: save, isPending } = useAdminMutation((data: typeof patch) => driverApi.updateDriverProfile(data), {
    refreshes: ["admin-drivers", "admin-kyc"],
    success: {
      title: "Đã lưu hồ sơ tài xế",
      description: "Thay đổi giấy tờ của hồ sơ đã duyệt sẽ vào hàng chờ duyệt.",
    },
  });

  const text = (label: string, field: keyof DriverProfile, placeholder?: string, isNumber = false) => (
    <TextField
      label={label}
      value={(values[field] as string | undefined) ?? ""}
      onChangeText={(next) => change({ [field]: next })}
      placeholder={placeholder}
      keyboardType={isNumber ? "number-pad" : "default"}
    />
  );

  return (
    <Sheet
      sheet={sheet}
      title="Kiểm duyệt tài xế"
      isForm
      footer={
        <Button
          label="Lưu kiểm duyệt"
          icon={Save}
          isLoading={isPending}
          disabled={!hasChanges}
          onPress={() => void save(patch).then((isSaved) => isSaved && sheet.close())}
        />
      }
    >
      <KycReview profileId={driver.id} onReviewed={sheet.close} onView={(uri, label) => setImage({ uri, label })} />
      <Tabs tabs={PARTS} value={part} onChange={setPart} />

      <Card title={PARTS.find(({ id }) => id === part)!.label} icon={PARTS.find(({ id }) => id === part)!.icon}>
        <View className="gap-3">
          {DOCUMENTS[part].map((document) => (
            <DocumentControl
              key={document.label}
              document={document}
              values={values}
              onChange={change}
              onView={(uri, label) => setImage({ uri, label })}
            />
          ))}
        </View>
      </Card>

      {part === "identity" ? (
        <Card title="Chi tiết nhân thân" icon={IdCard}>
          <View className="gap-5">
            <TextField label="Họ và tên" value={driver.user.name} editable={false} />
            <TextField label="Email" value={driver.user.email} editable={false} />
            {text("Số CCCD", "national_id_number", "12 chữ số", true)}
          </View>
        </Card>
      ) : null}

      {part === "vehicle" ? (
        <Card title="Thông số xe" icon={Settings}>
          <View className="gap-5">
            {text("Biển số", "vehicle_license_plate", "59X1-123.45")}
            <ChoiceField
              label="Loại xe"
              options={VEHICLE_TYPES}
              value={values.vehicle_type ?? ""}
              onChange={(vehicle_type) => change({ vehicle_type })}
            />
            {text("Hãng xe", "vehicle_brand", "Honda")}
            {text("Dòng xe", "vehicle_model", "Wave Alpha")}
          </View>
        </Card>
      ) : null}

      {part === "finance" ? (
        <>
          <Card title="Tài khoản nhận tiền" icon={CreditCard}>
            <View className="gap-5">
              {text("Ngân hàng", "bank_name", "Vietcombank")}
              {text("Chi nhánh", "bank_branch")}
              {text("Chủ tài khoản", "bank_account_holder")}
              {text("Số tài khoản", "bank_account_number", undefined, true)}
            </View>
          </Card>
          <Card title="Doanh thu và vận hành" icon={Wallet}>
            <View className="gap-5">
              <SliderField
                label="Hạn mức COD"
                value={values.codLimit ?? 0}
                onChange={(codLimit) => change({ codLimit })}
                max={MAX_COD}
                step={COD_STEP}
                format={vnd}
                hint="Tổng tiền thu hộ tối đa mà tài xế được giữ cùng lúc."
              />
              {text("Mã số thuế", "tax_code", "MST-000000000")}
            </View>
          </Card>
        </>
      ) : null}

      {part === "system" ? (
        <Card title="Điều chỉnh của quản trị" icon={Settings}>
          <View className="gap-5">
            <ChoiceField
              label="Trạng thái hoạt động"
              options={STATUSES}
              value={values.status}
              onChange={(status) => change({ status })}
            />
            <SliderField
              label="Điểm đánh giá"
              value={values.averageRating ?? 0}
              onChange={(averageRating) => change({ averageRating })}
              max={5}
              step={0.1}
              format={(value) => value.toFixed(1).replace(".", ",")}
            />
            <StepperField
              label="Số chuyến đã hoàn thành"
              value={values.completedTrips ?? 0}
              onChange={(completedTrips) => change({ completedTrips })}
            />
          </View>
        </Card>
      ) : null}
      {hasChanges ? (
        <Text className="text-center text-xs font-semibold text-gray-400">
          Có {Object.keys(patch).length - 1} thay đổi chưa lưu
        </Text>
      ) : null}
      <ImageViewer image={image} onClose={() => setImage(null)} />
    </Sheet>
  );
}
