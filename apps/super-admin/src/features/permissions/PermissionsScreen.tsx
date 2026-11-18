import React from "react";
import { View } from "react-native";
import { EmptyState } from "@repo/app-ui";
import { ShieldCheck } from "@repo/ui";
import { PageHeader } from "@/components/PageHeader";

/** Nothing to manage yet: the backend has no endpoints for it, and the web shows the same. */
export function PermissionsScreen() {
  return (
    <View className="flex-1 justify-center bg-[#F7F7F7]">
      <EmptyState
        className="px-8 pb-16"
        icon={ShieldCheck}
        title="Quản lý phân quyền"
        description="Phân vai trò và quyền hạn truy cập cho các tài khoản quản trị viên."
      />
      <PageHeader title="Phân quyền" />
    </View>
  );
}
