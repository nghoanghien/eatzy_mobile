import React, { useState } from "react";
import { Text, View } from "react-native";
import { systemConfigApi } from "@repo/api";
import type { SystemParameter } from "@repo/types";
import { Info, useSwipeConfirmation } from "@repo/ui";
import { Button } from "@/components/Button";
import { Card, Note } from "@/components/Details";
import { AmountField, ChoiceField, TextField } from "@/components/Fields";
import { Sheet, type SheetState } from "@/components/Sheet";
import { useAdminMutation } from "@/hooks/useAdminMutation";
import { aboutOf, errorOf, valueOf } from "./config";

export function ConfigForm({ sheet, config }: { sheet: SheetState; config: SystemParameter }) {
  const { configKey, configValue, description } = config;
  const { name, kind, unit } = aboutOf(configKey);
  const [value, setValue] = useState(configValue ?? "");
  const { confirm } = useSwipeConfirmation();
  const error = errorOf(configKey, value);
  const common = { label: "Giá trị mới", unit, error };

  const { run: save, isPending } = useAdminMutation(
    (next: string) => systemConfigApi.updateConfig({ id: config.id, configKey, configValue: next, description }),
    { refreshes: ["admin-configs"], success: { title: "Đã lưu cấu hình", description: name } },
  );
  const submit = () =>
    confirm({
      title: `Đổi ${name.toLowerCase()}?`,
      description: `${valueOf(configKey, configValue)} → ${valueOf(configKey, value.trim())}. Áp dụng cho toàn hệ thống.`,
      confirmText: "Trượt để lưu",
      type: configKey === "MAINTENANCE_MODE" && value === "true" ? "danger" : "success",
      onConfirm: async () => {
        if (await save(value.trim())) sheet.close();
      },
    });

  return (
    <Sheet
      sheet={sheet}
      title="Sửa cấu hình"
      note={configKey}
      height="70%"
      isForm
      footer={
        <>
          <Button look="plain" label="Hủy" isWide={false} onPress={sheet.close} />
          <Button
            label="Lưu cấu hình"
            isLoading={isPending}
            disabled={!!error || value.trim() === configValue}
            onPress={submit}
          />
        </>
      }
    >
      <Card title={name}>
        <View className="gap-5">
          <View className="rounded-[20px] bg-gray-50 px-4 py-3">
            <Text className="text-[11px] font-semibold text-gray-400">Giá trị hiện tại</Text>
            <Text className="font-anton text-2xl leading-[34px] text-[#1A1A1A]">{valueOf(configKey, configValue)}</Text>
          </View>
          {kind === "boolean" ? (
            <ChoiceField
              label={common.label}
              options={[
                { value: "true", label: "Bật" },
                { value: "false", label: "Tắt" },
              ]}
              value={value}
              onChange={setValue}
            />
          ) : kind === "currency" && !Number.isNaN(Number(value)) ? (
            <AmountField {...common} value={Number(value)} onChange={(next) => setValue(String(next))} />
          ) : (
            <TextField
              {...common}
              value={kind === "text" ? value : value.replace(".", ",")}
              onChangeText={(text) => setValue(kind === "text" ? text : text.replace(",", "."))}
              keyboardType={kind === "text" ? "default" : "decimal-pad"}
            />
          )}
        </View>
      </Card>
      {description ? <Note icon={Info}>{description}</Note> : null}
    </Sheet>
  );
}
