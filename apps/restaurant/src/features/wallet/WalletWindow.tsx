import React, { Fragment, type ReactNode } from "react";
import { Text, View } from "react-native";
import { Button, type SheetState } from "@repo/app-ui/kit";
import { Banknote } from "@repo/ui";
import { DetailsWindow, PlainCard } from "@/shared/DetailsWindow";

interface WalletWindowProps {
  sheet: SheetState;
  /** With the balance on it. */
  card: ReactNode;
  facts: { label: string; value: string }[];
  /** Not before the balance is known. */
  onWithdraw?: () => void;
}

/** The wallet on a tablet, where the page itself has only the table. */
export const WalletWindow = ({ sheet, card, facts, onWithdraw }: WalletWindowProps) => (
  <DetailsWindow
    sheet={sheet}
    title="Your wallet"
    note="What your store has earned with Eatzy"
    width={560}
    isPlain
    footer={<Button label="Withdraw" icon={Banknote} disabled={!onWithdraw} onPress={() => onWithdraw?.()} />}
  >
    {card}
    <PlainCard className="rounded-[28px] px-6 py-2">
      {facts.map(({ label, value }, i) => (
        <Fragment key={label}>
          {i > 0 ? <View className="h-px bg-gray-100" /> : null}
          <View className="flex-row items-center justify-between gap-4 py-3.5">
            <Text className="text-sm font-medium text-gray-500">{label}</Text>
            <Text numberOfLines={1} className="shrink text-sm font-bold text-gray-900">
              {value}
            </Text>
          </View>
        </Fragment>
      ))}
    </PlainCard>
  </DetailsWindow>
);
