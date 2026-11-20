import React, { useState } from "react";
import { View } from "react-native";
import { systemConfigApi } from "@repo/api";
import type { SystemParameter } from "@repo/types";
import { Info, Save, Settings, useSwipeConfirmation } from "@repo/ui";
import { Button } from "@/components/Button";
import { Card, Figure, Note } from "@/components/Details";
import { AmountField, ChoiceField, TextField } from "@/components/Fields";
import { Sheet, type SheetState } from "@/components/Sheet";
import { useAdminMutation } from "@/hooks/useAdminMutation";
import { dateOf } from "@/shared/format";
import { aboutOf, errorOf, valueOf } from "./config";

export function ConfigForm({ sheet, config }: { sheet: SheetState; config: SystemParameter }) {
  const { configKey, configValue, description, updatedAt } = config;
  const { name, kind, unit } = aboutOf(configKey);
  const [value, setValue] = useState(configValue ?? "");
  const { confirm } = useSwipeConfirmation();
  const error = errorOf(configKey, value);
  const common = { label: "New value", unit, error };

  const { run: save, isPending } = useAdminMutation(
    (next: string) => systemConfigApi.updateConfig({ id: config.id, configKey, configValue: next, description }),
    { refreshes: ["admin-configs"], success: { title: "Setting saved", description: name } },
  );
  const submit = () =>
    confirm({
      title: `Change ${name.toLowerCase()}?`,
      description: `${valueOf(configKey, configValue)} → ${valueOf(configKey, value.trim())}. It applies to the whole system.`,
      confirmText: "Slide to save",
      type: configKey === "MAINTENANCE_MODE" && value === "true" ? "danger" : "success",
      onConfirm: async () => {
        if (await save(value.trim())) sheet.close();
      },
    });

  return (
    <Sheet
      sheet={sheet}
      title="Edit Setting"
      height="70%"
      isForm
      footer={
        <Button
          label="Save setting"
          icon={Save}
          isLoading={isPending}
          disabled={!!error || value.trim() === configValue}
          onPress={submit}
        />
      }
    >
      <Card title={name} icon={Settings}>
        <View className="gap-5">
          <View className="flex-row gap-3">
            <Figure label="Current" value={valueOf(configKey, configValue)} />
            <Figure label="Updated" value={dateOf(updatedAt)} />
          </View>
          {kind === "boolean" ? (
            <ChoiceField
              label={common.label}
              options={[
                { value: "true", label: "On" },
                { value: "false", label: "Off" },
              ]}
              value={value}
              onChange={setValue}
            />
          ) : kind === "currency" && !Number.isNaN(Number(value)) ? (
            <AmountField {...common} value={Number(value)} onChange={(next) => setValue(String(next))} />
          ) : (
            <TextField
              {...common}
              value={value}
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
