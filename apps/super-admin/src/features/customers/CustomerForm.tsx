import React, { useState } from "react";
import { View } from "react-native";
import { customerApi, userApi } from "@repo/api";
import type { ResCustomerProfileDTO } from "@repo/types";
import { useSwipeConfirmation } from "@repo/ui";
import { Button } from "@/components/Button";
import { Card } from "@/components/Details";
import { DateField, TextField } from "@/components/Fields";
import { Sheet, type SheetState } from "@/components/Sheet";
import { useAdminMutation } from "@/hooks/useAdminMutation";
import { PlaceField } from "./PlaceField";

export function CustomerForm({ sheet, customer }: { sheet: SheetState; customer: ResCustomerProfileDTO }) {
  const { user } = customer;
  const [name, setName] = useState(user.name);
  const [hometown, setHometown] = useState(customer.hometown ?? "");
  const [dateOfBirth, setDateOfBirth] = useState(customer.date_of_birth?.slice(0, 10) ?? "");
  const { confirm } = useSwipeConfirmation();
  const isFuture = !!dateOfBirth && Date.parse(dateOfBirth) > Date.now();

  const { run: save, isPending } = useAdminMutation(
    async () => {
      // The name belongs to the account, the rest to the profile
      await userApi.updateUser({ id: user.id, name: name.trim() });
      await customerApi.updateCustomer({ id: customer.id, dateOfBirth: dateOfBirth || null, hometown });
    },
    { refreshes: ["admin-customers"], success: { title: "Đã cập nhật khách hàng", description: name.trim() } },
  );

  const submit = () =>
    confirm({
      title: "Cập nhật thông tin?",
      description: `Hồ sơ của ${user.name} sẽ được thay bằng thông tin vừa nhập.`,
      confirmText: "Trượt để cập nhật",
      type: "success",
      onConfirm: async () => {
        if (await save(undefined)) sheet.close();
      },
    });

  return (
    <Sheet
      sheet={sheet}
      title="Sửa khách hàng"
      note={`Mã #${customer.id}`}
      isForm
      footer={
        <>
          <Button look="plain" label="Hủy" isWide={false} onPress={sheet.close} />
          <Button label="Lưu thay đổi" isLoading={isPending} disabled={!name.trim() || isFuture} onPress={submit} />
        </>
      }
    >
      <Card title="Thông tin cá nhân">
        <View className="gap-5">
          <TextField
            label="Họ và tên"
            isRequired
            value={name}
            onChangeText={setName}
            autoCapitalize="words"
            error={name.trim() ? undefined : "Nhập họ và tên"}
          />
          <DateField
            label="Ngày sinh"
            value={dateOfBirth}
            onChange={setDateOfBirth}
            canClear
            error={isFuture ? "Ngày sinh không thể ở tương lai" : undefined}
          />
          <PlaceField label="Quê quán" value={hometown} onChange={setHometown} />
        </View>
      </Card>
      <Card title="Tài khoản">
        <View className="gap-5">
          <TextField label="Số điện thoại" value={user.phoneNumber ?? ""} editable={false} />
          <TextField
            label="Email"
            value={user.email ?? ""}
            editable={false}
            hint="Số điện thoại và email chỉ khách hàng tự đổi được."
          />
        </View>
      </Card>
    </Sheet>
  );
}
