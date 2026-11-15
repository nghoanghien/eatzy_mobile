import React, { useState } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Button, List } from "@repo/ui";
import { RestaurantBottomNav } from "../navigation";
import { Failure, Field, panel } from "../menu/MenuParts";
import { FinanceChoices, money } from "../reports/ReportParts";
import { vietnamDateTime } from "../history/history";
import {
  ledgerDelta,
  walletFilters,
  type LedgerEntry,
  type LedgerParams,
  type WalletFilters,
} from "../../services/restaurant-api/wallet";
import { useRestaurantWallet } from "./useRestaurantWallet";
const initialFilters = (): WalletFilters => ({
  search: "",
  transactionId: "",
  direction: "ALL",
  status: "",
  sort: "createdAt,desc",
});
const sortOptions = [
  { value: "createdAt,desc", label: "Mới nhất trước" },
  { value: "createdAt,asc", label: "Cũ nhất trước" },
  { value: "amount,desc", label: "Số tiền giảm dần" },
  { value: "amount,asc", label: "Số tiền tăng dần" },
];
export function WalletScreen() {
  const [draft, setDraft] = useState(initialFilters),
    [applied, setApplied] = useState(initialFilters),
    [params, setParams] = useState<LedgerParams>({}),
    [error, setError] = useState<unknown>();
  const [openFilters, setOpenFilters] = useState(false),
    [selected, setSelected] = useState<number>();
  const wallet = useRestaurantWallet(params);
  const edit = (patch: Partial<WalletFilters>) =>
    setDraft((value) => ({ ...value, ...patch }));
  const apply = () => {
    try {
      const next = walletFilters(draft);
      setParams(next);
      setApplied({ ...draft });
      setError(undefined);
      setSelected(undefined);
      setOpenFilters(false);
    } catch (cause) {
      setError(cause);
    }
  };
  const header = (
    <View style={{ padding: 16, gap: 16 }}>
      <Text style={{ fontSize: 26, fontWeight: "800" }}>Ví quán</Text>
      <View style={panel}>
        <Text style={{ fontSize: 20, fontWeight: "700" }}>Số dư hiện tại</Text>
        {wallet.wallet.isLoading && (
          <ActivityIndicator accessibilityLabel="Đang tải số dư" />
        )}
        {wallet.wallet.data && (
          <>
            <Text style={{ fontSize: 28, fontWeight: "800" }}>
              {money(wallet.wallet.data.balance)}
            </Text>
            <Text>{`Ví #${wallet.wallet.data.id} · Tài khoản #${wallet.wallet.data.user.id}`}</Text>
          </>
        )}
        {wallet.wallet.error && (
          <Failure error={wallet.wallet.error} retry={wallet.refresh} />
        )}
        <Text>
          Số dư được đọc từ ví; không tính từ các giao dịch đang hiển thị.
        </Text>
      </View>
      <Button
        variant="secondary"
        disabled={wallet.wallet.isFetching || wallet.ledger.isFetching}
        onPress={wallet.refresh}
      >
        Tải lại ví và giao dịch
      </Button>
      <Button
        variant="secondary"
        onPress={() => setOpenFilters((value) => !value)}
      >
        {openFilters ? "Ẩn tìm kiếm giao dịch" : "Tìm kiếm & lọc giao dịch"}
      </Button>
      {openFilters && (
        <View style={panel}>
          <Field
            label="Tìm loại hoặc mô tả (tối đa 100 ký tự)"
            value={draft.search}
            onChangeText={(search) => edit({ search })}
          />
          <Field
            label="ID giao dịch chính xác"
            value={draft.transactionId}
            keyboardType="number-pad"
            onChangeText={(transactionId) => edit({ transactionId })}
          />
          <Text>
            Nếu nhập cả ID và nội dung, kết quả khớp một trong hai, trong bộ lọc
            đang chọn của ví này.
          </Text>
          <FinanceChoices
            label="Chiều giao dịch"
            value={draft.direction}
            options={[
              { value: "ALL", label: "Tất cả" },
              { value: "IN", label: "Ghi có" },
              { value: "OUT", label: "Ghi nợ" },
            ]}
            onChange={(direction) => edit({ direction })}
          />
          <FinanceChoices
            label="Trạng thái giao dịch"
            value={draft.status}
            options={[
              { value: "", label: "Tất cả" },
              ...["SUCCESS", "PENDING", "FAILED"].map((value) => ({
                value,
                label: value,
              })),
            ]}
            onChange={(status) => edit({ status })}
          />
          <Button onPress={apply}>Áp dụng tìm kiếm ví</Button>
          <FinanceChoices
            label="Sắp xếp giao dịch"
            value={draft.sort ?? "createdAt,desc"}
            options={sortOptions}
            onChange={(sort) => edit({ sort })}
          />
          <Button
            variant="secondary"
            onPress={() => {
              setDraft(initialFilters());
              setApplied(initialFilters());
              setParams({});
              setSelected(undefined);
              setError(undefined);
            }}
          >
            Xóa bộ lọc ví
          </Button>
        </View>
      )}
      {Boolean(error) && <Failure error={error} />}
      <Text style={{ fontSize: 20, fontWeight: "700" }}>Lịch sử giao dịch</Text>
      <Text>{`Đã tải ${wallet.entries.length}${wallet.total === undefined ? "" : `/${wallet.total}`} giao dịch · ${sortOptions.find((option) => option.value === (params.sort ?? "createdAt,desc"))?.label ?? "Theo lựa chọn"} · Giờ Việt Nam`}</Text>
      {Boolean(applied.search || applied.transactionId || params.filter) && (
        <Text>{`Bộ lọc đang áp dụng: ${applied.direction === "IN" ? "Ghi có" : applied.direction === "OUT" ? "Ghi nợ" : "Mọi loại"} · ${applied.status || "Mọi trạng thái"}${applied.search ? ` · Nội dung: ${applied.search}` : ""}${applied.transactionId ? ` · ID ${applied.transactionId}` : ""}`}</Text>
      )}
      {wallet.ledger.isLoading && (
        <ActivityIndicator accessibilityLabel="Đang tải giao dịch" />
      )}
      {wallet.ledger.error && (
        <Failure error={wallet.ledger.error} retry={wallet.refresh} />
      )}
    </View>
  );
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#f3f4f6" }}>
      <List<LedgerEntry>
        data={wallet.entries}
        estimatedItemSize={200}
        extraData={[params, selected]}
        keyExtractor={(row) => String(row.id)}
        ListHeaderComponent={header}
        bottomSpacing={150}
        emptyTitle={
          wallet.ledger.isLoading || wallet.ledger.error
            ? ""
            : "Không có giao dịch phù hợp"
        }
        ListFooterComponent={
          <View style={{ padding: 16, gap: 12 }}>
            {wallet.ledger.isFetchingNextPage && (
              <ActivityIndicator accessibilityLabel="Đang tải trang giao dịch tiếp theo" />
            )}
            {wallet.ledger.hasNextPage && (
              <Button
                disabled={wallet.ledger.isFetching}
                onPress={wallet.loadMore}
              >
                Tải thêm giao dịch
              </Button>
            )}
          </View>
        }
        renderItem={({ item }) => {
          const delta = ledgerDelta(item);
          return (
            <Pressable
              accessibilityRole="button"
              onPress={() =>
                setSelected((value) =>
                  value === item.id ? undefined : item.id,
                )
              }
              style={{ ...panel, marginHorizontal: 16, marginBottom: 12 }}
            >
              <Text
                style={{ fontWeight: "700" }}
              >{`#${item.id} · ${item.transactionType} · ${item.status}`}</Text>
              <Text>{item.description}</Text>
              <Text>{vietnamDateTime(item.createdAt)}</Text>
              <Text style={{ fontSize: 20, fontWeight: "700" }}>
                {delta === null
                  ? `Số tiền gốc: ${money(item.amount)}`
                  : `${delta > 0 ? "+" : ""}${money(delta)}`}
              </Text>
              <Text>{`Số dư sau giao dịch: ${money(item.balanceAfter)}`}</Text>
              {selected === item.id && (
                <View style={{ gap: 8 }}>
                  <Text>{`Chủ ví: ${item.wallet.user.name ?? `Tài khoản #${item.wallet.user.id}`} · Ví #${item.wallet.id}`}</Text>
                  <Text>{`Ngày giao dịch: ${vietnamDateTime(item.transactionDate)}`}</Text>
                  <Text>{`Đơn liên quan: ${item.order ? `#${item.order.id}` : "Không có"}`}</Text>
                  <Text>{`Amount từ server: ${money(item.amount)}`}</Text>
                  <Text>
                    Giao dịch PENDING hoặc FAILED chưa được tính là tiền đã ghi
                    vào ví. Chiều ghi có/ghi nợ dựa theo loại giao dịch.
                  </Text>
                </View>
              )}
            </Pressable>
          );
        }}
      />
      <RestaurantBottomNav />
    </SafeAreaView>
  );
}
