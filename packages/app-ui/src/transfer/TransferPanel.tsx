import React, { memo, useEffect, useRef, useState } from "react";
import { Animated, Linking, ScrollView, StyleSheet, Text, View } from "react-native";
import * as Clipboard from "expo-clipboard";
import { Image } from "expo-image";
import { formatVnd } from "@repo/lib";
import type { TransferState } from "@repo/types";
import {
  Check,
  Clock,
  Copy,
  Download,
  Landmark,
  LayoutGrid,
  Pressable,
  TriangleAlert,
  Zap,
  haptic,
  playUiSound,
} from "@repo/ui";
import { savePhoto } from "../../modules/photo-saver";
import { MICRO, copy } from "../kit/Details";
import { sileo } from "../toast/sileo";
import { SheetEntrance } from "../ui/SheetAway";
import { ShimmerBox } from "../ui/ShimmerBox";
import { FILLED_IN_APPS, OTHER_APPS, bankLink, type BankApp } from "./banks";
import { Countdown } from "./Countdown";

const QR = 208;
/** So long the sheet says that the money is there, before it goes. */
const PAID_MS = 2400;
/** Time to read that the code was saved, before the app of the bank covers it. */
const READ_MS = 900;
const BELOW = { opacity: 0, translateY: 14 };
const ENTER = { type: "spring", stiffness: 240, damping: 28, mass: 0.9 } as const;
const CARD = "rounded-[32px] border border-gray-100/50 bg-white";

/** What the texts say, which depends on what is paid. */
export interface TransferWords {
  /** Another amount than the right one came in. */
  wrongAmount: string;
  /** The time is up. */
  late: string;
  paid: (amount: string) => string;
}

interface TransferPanelProps {
  /** `null` until it is known. */
  payment: TransferState | null;
  words: TransferWords;
  /** What stands there once nobody should pay any more. */
  over: React.ReactNode;
  /** Name of the picture among the photos. */
  pictureName: string;
  /** Link of this app, for the way back from the bank. */
  returnTo: string;
  /** After the word that the money is there. */
  onDone: () => void;
}

/** The QR code of a transfer, the bank apps that can make it, and the word that the money is there. */
export const TransferPanel = memo(function TransferPanel(props: TransferPanelProps) {
  const { payment, words, over, pictureName, returnTo, onDone } = props;
  const [isLate, setIsLate] = useState(false);
  if (payment?.status === "PAID") return <TransferPaid text={words.paid(formatVnd(payment.amount))} onDone={onDone} />;
  if (payment && !payment.transfer) return over;
  const endsAt = payment?.expiresAt ? Date.parse(payment.expiresAt) : null;

  return (
    <ScrollView
      className="flex-1"
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 24, gap: 12 }}
    >
      {payment?.needsReview ? (
        <View className="flex-row gap-3 rounded-[24px] border border-amber-200 bg-amber-50 p-4">
          <TriangleAlert size={20} color="#B45309" />
          <Text className="flex-1 text-[13px] font-medium leading-[19px] text-amber-800">{words.wrongAmount}</Text>
        </View>
      ) : null}

      <SheetEntrance from={BELOW} transition={{ ...ENTER, delay: 60 }}>
        <View className={`${CARD} items-center p-5`} style={styles.shadow}>
          <QrPicture url={payment?.transfer?.qrUrl} />
          <Text className="mt-3 text-[28px] font-extrabold leading-[34px] tracking-tight text-[#1A1A1A]">
            {payment ? formatVnd(payment.amount) : " "}
          </Text>
          <View className="mt-3 flex-row items-center gap-2">
            <View className="h-10 flex-row items-center gap-1.5 rounded-full bg-gray-100 px-4">
              <Clock size={15} color={isLate ? "#DC2626" : "#6B7280"} strokeWidth={2.5} />
              {endsAt ? (
                <Countdown
                  endsAt={endsAt}
                  onEnd={() => setIsLate(true)}
                  className={`text-sm font-bold ${isLate ? "text-red-600" : "text-gray-700"}`}
                />
              ) : (
                <Text className="text-sm font-bold text-gray-400">--:--</Text>
              )}
            </View>
            <Pressable
              disabled={!payment?.transfer}
              onPress={() => void saveQr(pictureName, payment!.transfer!.qrUrl, true)}
              className="h-10 flex-row items-center gap-1.5 rounded-full bg-[#1A1A1A] px-4 active:scale-95"
            >
              <Download size={15} color="#fff" strokeWidth={2.5} />
              <Text className="text-sm font-bold text-white">Save QR</Text>
            </Pressable>
          </View>
          {isLate ? (
            <Text className="mt-3 text-center text-[13px] font-medium leading-[19px] text-red-600">{words.late}</Text>
          ) : null}
        </View>
      </SheetEntrance>

      <SheetEntrance from={BELOW} transition={{ ...ENTER, delay: 110 }}>
        <Banks payment={payment} pictureName={pictureName} returnTo={returnTo} isDisabled={isLate} />
      </SheetEntrance>

      <SheetEntrance from={BELOW} transition={{ ...ENTER, delay: 160 }}>
        <View className={`${CARD} px-5 py-3`} style={styles.shadow}>
          <Detail label="Bank" value={payment?.transfer?.bankName} />
          <Detail label="Account number" value={payment?.transfer?.accountNumber} what="the account number" />
          <Detail label="Account holder" value={payment?.transfer?.accountName} />
          <Detail
            label="Amount"
            value={payment ? formatVnd(payment.amount) : undefined}
            copied={payment ? String(Math.round(payment.amount)) : undefined}
            what="the amount"
          />
          <Detail label="Content" value={payment?.transfer?.content} what="the content" isLast />
        </View>
      </SheetEntrance>

      <Text className="px-4 text-center text-xs font-medium leading-[18px] text-gray-500">
        Please keep the amount and the content as they are: that is how we know that the transfer is yours. This page
        changes by itself once the money is there.
      </Text>
    </ScrollView>
  );
});

/** Says whether it is among the photos now. */
async function saveQr(name: string, url: string, isAsked: boolean) {
  // The one that is on screen already: to load it again can take long
  const shown = await Image.getCachePathAsync(url).catch(() => null);
  const isSaved = await savePhoto(shown ? `file://${shown}` : url, name);
  if (isSaved) sileo.success({ title: "QR code saved", description: "Choose it from your photos in your bank app." });
  else if (isAsked)
    sileo.error({ title: "The QR code was not saved", description: "Take a screenshot, or copy the details below." });
  return isSaved;
}

function QrPicture({ url }: { url?: string }) {
  const [state, setState] = useState<"loading" | "shown" | "failed">("loading");
  const [round, setRound] = useState(0);
  return (
    <View className="overflow-hidden rounded-[24px] border border-gray-100 bg-white p-2.5">
      <View style={{ width: QR, height: QR }}>
        {url ? (
          <Image
            key={round}
            source={url}
            accessibilityLabel="QR code of the transfer"
            contentFit="contain"
            transition={200}
            onLoad={() => setState("shown")}
            onError={() => setState("failed")}
            style={StyleSheet.absoluteFill}
          />
        ) : null}
        {state === "loading" ? <ShimmerBox className="h-full w-full rounded-[16px]" /> : null}
        {state === "failed" ? (
          <Pressable
            onPress={() => {
              setState("loading");
              setRound((n) => n + 1);
            }}
            className="flex-1 items-center justify-center rounded-[16px] bg-gray-50 px-4"
          >
            <Text className="text-center text-[13px] font-bold leading-[19px] text-gray-600">
              The QR code did not load.{"\n"}Tap to try again.
            </Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

interface BanksProps {
  payment: TransferState | null;
  pictureName: string;
  returnTo: string;
  isDisabled: boolean;
}

function Banks({ payment, pictureName, returnTo, isDisabled }: BanksProps) {
  const [areAllShown, setAreAllShown] = useState(false);
  const isBusy = useRef(false);

  const open = async (app: BankApp) => {
    const transfer = payment?.transfer;
    if (!transfer || isBusy.current) return;
    isBusy.current = true;
    try {
      if (!app.isFilledIn) {
        // Nothing is filled in there: the code can be chosen from the photos, or else the number pasted
        if (!(await saveQr(pictureName, transfer.qrUrl, false))) {
          await Clipboard.setStringAsync(transfer.accountNumber);
          sileo.info({ title: "Account number copied", description: "Copy the amount and the content here as well." });
        }
        await new Promise((resolve) => setTimeout(resolve, READ_MS));
      }
      await Linking.openURL(bankLink(app, transfer, payment.amount, returnTo));
    } catch {
      sileo.error({ title: `${app.name} did not open`, description: "Scan the QR code with your bank app instead." });
    } finally {
      isBusy.current = false;
    }
  };

  return (
    <View
      className={`${CARD} p-5 ${isDisabled ? "opacity-40" : ""}`}
      style={styles.shadow}
      pointerEvents={isDisabled ? "none" : "auto"}
    >
      <View className="flex-row items-center gap-2">
        <Landmark size={19} color="#9CA3AF" />
        <Text className="flex-1 text-base font-bold tracking-tight text-[#1A1A1A]">Open bank app</Text>
        <View className="flex-row items-center gap-1 rounded-full bg-lime-100 px-2 py-1">
          <Zap size={11} color="#4D7C0F" fill="#4D7C0F" />
          <Text className="text-[10px] font-bold text-lime-700">Auto-filled</Text>
        </View>
      </View>
      <View className="mt-3 flex-row flex-wrap">
        {FILLED_IN_APPS.map((app) => (
          <BankTile key={app.id} app={app} onPress={open} />
        ))}
        <Tile label={areAllShown ? "Fewer" : "Other banks"} onPress={() => setAreAllShown((is) => !is)}>
          <LayoutGrid size={22} color="#6B7280" />
        </Tile>
      </View>
      {areAllShown ? (
        <>
          <Text className="mb-1 mt-3 text-[13px] font-medium leading-[19px] text-gray-500">
            These cannot be filled in. We save the QR code to your photos, and you choose it in the scanner of the bank.
          </Text>
          <View className="flex-row flex-wrap">
            {OTHER_APPS.map((app) => (
              <BankTile key={app.id} app={app} onPress={open} />
            ))}
          </View>
        </>
      ) : null}
    </View>
  );
}

const BankTile = memo(function BankTile({ app, onPress }: { app: BankApp; onPress: (app: BankApp) => void }) {
  const [isShown, setIsShown] = useState(false);
  return (
    <Tile label={app.name} onPress={() => onPress(app)}>
      <Image
        source={app.logo}
        contentFit="contain"
        cachePolicy="memory-disk"
        onLoad={() => setIsShown(true)}
        style={styles.logo}
      />
      {/* The logos come from the web, and the first time that can take a while */}
      {isShown ? null : (
        <View className="absolute inset-0 items-center justify-center px-1.5">
          <Text numberOfLines={1} adjustsFontSizeToFit className="text-[13px] font-extrabold text-gray-500">
            {app.name.split(" ")[0]}
          </Text>
        </View>
      )}
      {app.isFilledIn ? (
        <View className="absolute -right-1.5 -top-1.5 h-5 w-5 items-center justify-center rounded-full border-2 border-white bg-lime-500">
          <Zap size={9} color="#fff" fill="#fff" />
        </View>
      ) : null}
    </Tile>
  );
});

function Tile({ label, onPress, children }: { label: string; onPress: () => void; children: React.ReactNode }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      className="w-1/3 items-center px-1 py-2 active:scale-95"
    >
      <View className="h-14 w-20 items-center justify-center rounded-[18px] border border-gray-200 bg-white">
        {children}
      </View>
      <Text numberOfLines={1} className="mt-1.5 text-[11px] font-bold text-gray-600">
        {label}
      </Text>
    </Pressable>
  );
}

interface DetailProps {
  label: string;
  value?: string;
  /** What is copied, when it is not the value itself. */
  copied?: string;
  /** Makes it a button that copies. */
  what?: string;
  isLast?: boolean;
}

function Detail({ label, value, copied = value, what, isLast }: DetailProps) {
  return (
    <Pressable
      disabled={!what || !copied}
      onPress={() => void copy(copied!, what!)}
      accessibilityLabel={what ? `Copy ${what}` : undefined}
      className={`flex-row items-center gap-3 py-2.5 ${isLast ? "" : "border-b border-gray-100"}`}
    >
      <View className="flex-1">
        <Text className={MICRO}>{label}</Text>
        <Text className="mt-0.5 text-[15px] font-bold text-[#1A1A1A]">{value ?? "…"}</Text>
      </View>
      {what ? (
        <View className="h-8 w-8 items-center justify-center rounded-full bg-gray-100">
          <Copy size={14} color="#4B5563" />
        </View>
      ) : null}
    </Pressable>
  );
}

/** The money is there. */
export function TransferPaid({ text, onDone }: { text: string; onDone: () => void }) {
  const [pop] = useState(() => new Animated.Value(0));
  const done = useRef(onDone);
  done.current = onDone;
  useEffect(() => {
    playUiSound("success");
    haptic.success();
    Animated.spring(pop, { toValue: 1, stiffness: 260, damping: 16, mass: 0.8, useNativeDriver: true }).start();
    const timer = setTimeout(() => done.current(), PAID_MS);
    return () => clearTimeout(timer);
  }, [pop]);
  return (
    <View className="flex-1 items-center justify-center px-8 pb-16">
      <Animated.View
        className="h-24 w-24 items-center justify-center rounded-full bg-lime-500"
        style={{ transform: [{ scale: pop }], boxShadow: "0 16px 30px -8px rgba(132,204,22,0.55)" }}
      >
        <Check size={48} color="#fff" strokeWidth={3.5} />
      </Animated.View>
      <Text className="mt-6 text-[24px] font-extrabold leading-[30px] tracking-tight text-[#1A1A1A]">
        Payment received
      </Text>
      <Text className="mt-2 text-center text-[15px] font-medium leading-[22px] text-gray-500">{text}</Text>
    </View>
  );
}

interface TransferNoteProps {
  title: string;
  text: string;
  buttonText: string;
  onButtonPress: () => void;
}

/** In the place of the QR code, when there is none to pay. */
export function TransferNote({ title, text, buttonText, onButtonPress }: TransferNoteProps) {
  return (
    <View className="flex-1 items-center justify-center px-8 pb-16">
      <View className="h-20 w-20 items-center justify-center rounded-full bg-gray-200">
        <Clock size={36} color="#6B7280" />
      </View>
      <Text className="mt-6 text-[22px] font-extrabold leading-[29px] tracking-tight text-[#1A1A1A]">{title}</Text>
      <Text className="mt-2 text-center text-[15px] font-medium leading-[22px] text-gray-500">{text}</Text>
      <Pressable
        onPress={onButtonPress}
        className="mt-6 h-12 justify-center rounded-[20px] bg-[#1A1A1A] px-8 active:scale-95"
      >
        <Text className="text-base font-bold text-white">{buttonText}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  shadow: { boxShadow: "0 4px 20px rgba(0,0,0,0.03)" },
  logo: { width: 68, height: 36 },
});
