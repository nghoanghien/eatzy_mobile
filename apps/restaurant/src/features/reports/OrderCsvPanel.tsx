import React, { useEffect, useRef, useState } from "react";
import { Share, Text, TextInput, View } from "react-native";
import { Button } from "@repo/ui";
import {
  restaurantApi,
  restaurantSession,
} from "../../services/restaurant-api";
import type { ReportPeriod } from "../../services/restaurant-api/reports";
import { prepareOrderCsv } from "./csv";
import { Failure, panel } from "../menu/MenuParts";
export function OrderCsvPanel({
  period,
  epoch,
}: {
  period: ReportPeriod;
  epoch: number;
}) {
  const [csv, setCsv] = useState<string>(),
    [error, setError] = useState<unknown>(),
    [pending, setPending] = useState(false);
  const busy = useRef(false),
    controller = useRef<AbortController>(),
    mounted = useRef(true);
  const current = () =>
    mounted.current && restaurantSession.getSnapshot().epoch === epoch;
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      controller.current?.abort();
    };
  }, []);
  async function generate() {
    if (busy.current || !current()) return;
    busy.current = true;
    setPending(true);
    setError(undefined);
    setCsv(undefined);
    controller.current = new AbortController();
    try {
      const data = await prepareOrderCsv(
        period,
        restaurantApi.reports.orders,
        current,
        controller.current.signal,
      );
      if (current()) setCsv(data);
    } catch (cause) {
      if (current()) setError(cause);
    } finally {
      busy.current = false;
      if (current()) setPending(false);
    }
  }
  async function share() {
    if (!csv || busy.current || !current()) return;
    busy.current = true;
    setPending(true);
    setError(undefined);
    try {
      await Share.share({ title: "Báo cáo đơn CSV", message: csv });
    } catch (cause) {
      if (current()) setError(cause);
    } finally {
      busy.current = false;
      if (current()) setPending(false);
    }
  }
  return (
    <View style={panel}>
      <Text style={{ fontSize: 20, fontWeight: "700" }}>CSV chi tiết đơn</Text>
      <Text>
        Tối đa 31 ngày và 500 đơn. Tạo lại từ báo cáo đầy đủ của kỳ đã áp dụng.
      </Text>
      <Text>
        Hiện hỗ trợ xem và chia sẻ nội dung CSV dạng văn bản; chưa hỗ trợ lưu
        hoặc đính kèm tệp .csv.
      </Text>
      <Button disabled={pending} onPress={() => void generate()}>
        {pending ? "Đang xử lý CSV…" : "Tạo nội dung CSV"}
      </Button>
      {Boolean(error) && <Failure error={error} />}
      {csv !== undefined && (
        <>
          <Text>
            Nội dung có thông tin khách hàng; hãy kiểm tra người nhận trước khi
            chia sẻ.
          </Text>
          <TextInput
            accessibilityLabel="Nội dung CSV"
            value={csv}
            editable={false}
            multiline
            selectTextOnFocus
            style={{
              maxHeight: 180,
              borderWidth: 1,
              borderColor: "#9ca3af",
              color: "#111827",
              padding: 10,
            }}
          />
          <Button
            disabled={pending}
            variant="secondary"
            onPress={() => void share()}
          >
            Chia sẻ nội dung CSV
          </Button>
        </>
      )}
    </View>
  );
}
