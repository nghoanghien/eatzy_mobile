import React, { useState } from "react";
import { Text, View } from "react-native";
import { adminApi } from "@repo/api";
import type { Admin, AdminChange } from "@repo/types";
import { CalendarDays, LayoutDashboard, Mail, Phone, Save, ShieldCheck } from "@repo/ui";
import { Avatar, Button, Card, dateOf, InfoRow, Note, Pill, Sheet, type SheetState } from "@repo/app-ui/kit";
import { useAdminMutation } from "@/hooks/useAdminMutation";
import { accountState } from "@/shared/labels";
import { AccessFields } from "./AccessFields";
import { accessOf, accessText, isSameAccess } from "./admins";

interface AdminDetailsProps {
  sheet: SheetState;
  admin: Admin;
  /** Nobody changes their own access, or the last main admin could shut everybody out. */
  isSelf: boolean;
}

export function AdminDetails({ sheet, admin, isSelf }: AdminDetailsProps) {
  const [access, setAccess] = useState(() => accessOf(admin));
  const { run: change, isPending } = useAdminMutation((data: AdminChange) => adminApi.change(admin.id, data), {
    refreshes: ["admin-admins"],
    success: { title: "Access saved", description: admin.name },
  });
  const isEmpty = !access.isMain && access.areas.length === 0;
  const save = async () => {
    if (await change(access.isMain ? { isMain: true } : { isMain: false, areas: access.areas })) sheet.close();
  };

  return (
    <Sheet
      sheet={sheet}
      title={isSelf ? "Your Account" : "Admin"}
      footer={
        isSelf ? null : (
          <Button
            label="Save access"
            icon={Save}
            isLoading={isPending}
            disabled={isEmpty || isSameAccess(access, accessOf(admin))}
            onPress={() => void save()}
          />
        )
      }
    >
      <View className="items-center rounded-[32px] border border-gray-100/50 bg-white p-6">
        <Avatar name={admin.name} size={88} radius={44} />
        <Text className="mb-2 mt-3 text-center font-anton text-2xl font-bold leading-[34px] text-[#1A1A1A]">
          {admin.name}
        </Text>
        <View>
          <Pill {...accountState(admin.isActive)} />
        </View>
      </View>
      <Card title="Contact" icon={Phone}>
        <InfoRow icon={Mail} label="Email" value={admin.email} canCopy />
        <InfoRow icon={Phone} label="Phone number" value={admin.phoneNumber ?? ""} canCopy />
        {admin.createdAt ? <InfoRow icon={CalendarDays} label="Admin since" value={dateOf(admin.createdAt)} /> : null}
      </Card>
      {isSelf ? (
        <>
          <Card title="Access" icon={ShieldCheck}>
            <InfoRow icon={ShieldCheck} label="Role" value={accessText(admin).role} />
            <InfoRow icon={LayoutDashboard} label="Pages" value={accessText(admin).pages} />
          </Card>
          <Note icon={ShieldCheck}>Nobody changes their own access. Another main admin can do it for you.</Note>
        </>
      ) : (
        <Card title="Access" icon={ShieldCheck}>
          <AccessFields value={access} onChange={setAccess} error={isEmpty ? "Choose at least one page." : undefined} />
        </Card>
      )}
    </Sheet>
  );
}
