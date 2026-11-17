import React, { useState } from "react";
import { Text, View } from "react-native";
import { useMutation } from "@tanstack/react-query";
import { walletApi } from "@repo/api";
import { Check, Download, Pressable } from "@repo/ui";
import { Button } from "@/components/Button";
import { Card } from "@/components/Details";
import { ChoiceField } from "@/components/Fields";
import { Sheet, type SheetState } from "@/components/Sheet";
import {
  ALL_COLUMNS,
  FINANCE_EXPORT_COLUMNS,
  FINANCE_EXPORT_LIMIT,
  financeCsv,
  loadFinanceExport,
  type FinanceExportColumn,
} from "./financeExport";
import { shareCsv } from "./shareCsv";

interface ExportSheetProps {
  sheet: SheetState;
  /** What the list shows at the moment. */
  query: { search?: string; filter?: string; sort: string };
}

export function ExportSheet({ sheet, query }: ExportSheetProps) {
  const [scope, setScope] = useState<"current" | "all">("current");
  const [columns, setColumns] = useState<FinanceExportColumn[]>(ALL_COLUMNS);
  const toggle = (key: FinanceExportColumn) =>
    setColumns((now) => ALL_COLUMNS.filter((c) => (c === key ? !now.includes(c) : now.includes(c))));

  const { mutate, isPending, error } = useMutation({
    mutationFn: async () => {
      const rows = await loadFinanceExport(
        walletApi.getAllTransactions,
        scope === "current" ? query : { sort: "createdAt,desc" },
      );
      await shareCsv(financeCsv(rows, columns));
    },
    onSuccess: sheet.close,
    // Said in the sheet
    meta: { skipGlobalError: true },
  });

  return (
    <Sheet
      sheet={sheet}
      title="Xuất sổ giao dịch"
      note="Tệp CSV, mở được bằng Excel"
      height="82%"
      footer={
        <>
          <Button look="plain" label="Hủy" isWide={false} onPress={sheet.close} />
          <Button
            label={isPending ? "Đang xuất..." : "Xuất CSV"}
            icon={Download}
            isLoading={isPending}
            disabled={!columns.length}
            onPress={() => mutate()}
          />
        </>
      }
    >
      <Card title="Phạm vi">
        <ChoiceField
          label="Lấy những giao dịch nào"
          options={[
            { value: "current", label: "Theo bộ lọc hiện tại" },
            { value: "all", label: "Tất cả" },
          ]}
          value={scope}
          onChange={setScope}
          disabled={isPending}
          hint={`Tối đa ${FINANCE_EXPORT_LIMIT} dòng. Nhiều hơn thì hãy lọc bớt trước.`}
        />
      </Card>
      <Card title="Các cột">
        <View className="gap-1">
          {ALL_COLUMNS.map((key) => {
            const isOn = columns.includes(key);
            return (
              <Pressable
                key={key}
                onPress={() => toggle(key)}
                disabled={isPending}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: isOn }}
                className="h-12 flex-row items-center gap-3 active:opacity-60"
              >
                <View
                  className={`h-6 w-6 items-center justify-center rounded-lg ${isOn ? "bg-lime-500" : "bg-gray-200"}`}
                >
                  {isOn ? <Check size={14} color="#FFFFFF" strokeWidth={3.5} /> : null}
                </View>
                <Text className="text-[15px] font-semibold text-gray-900">{FINANCE_EXPORT_COLUMNS[key]}</Text>
              </Pressable>
            );
          })}
        </View>
      </Card>
      {error ? (
        <View className="rounded-[24px] bg-red-50 p-4">
          <Text className="text-sm font-semibold text-red-700">{error.message}</Text>
        </View>
      ) : null}
    </Sheet>
  );
}
