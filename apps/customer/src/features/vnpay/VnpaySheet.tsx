import React, { forwardRef, useCallback, useImperativeHandle, useRef, useState } from "react";
import { Linking, StyleSheet, Text, View } from "react-native";
import WebView from "react-native-webview";
import { paymentApi } from "@repo/api";
import { AppModal, OnSheetAway, isCancelled, sileo } from "@repo/app-ui";
import { TransferHeader, TransferNote, TransferPaid } from "@repo/app-ui/transfer";
import { formatVnd } from "@repo/lib";
import type { OrderResponse } from "@repo/types";
import { LoadingSpinner, useOverlayState } from "@repo/ui";
import { awaitsVnpay } from "@/features/bank-transfer/awaitsTransfer";
import type { TransferSheetHandle } from "@/features/bank-transfer/TransferSheet";
import { useMobileBackHandler } from "@/hooks/useMobileBackHandler";
import { useVnpayOrder } from "./useVnpayOrder";
import { describeFailure, isAppLink, readVnpayReturn, type VnpayReturn } from "./vnpayReturn";

const PAID = "00";
/** Links of bank apps have to get to `shouldLoad` as well. */
const ORIGINS = ["*"];

/** The pages of VNPay, inside the app: the end of them comes back here, and not to the website. */
function VnpaySheet(_: object, ref: React.Ref<TransferSheetHandle>) {
  const { name, isOpen, setIsOpen } = useOverlayState();
  const [placed, setPlaced] = useState<OrderResponse | null>(null);
  const [result, setResult] = useState<VnpayReturn | null>(null);
  const isBack = useRef(false);
  const close = useCallback(() => setIsOpen(false), [setIsOpen]);
  useMobileBackHandler(isOpen, close);
  const start = () => {
    isBack.current = false;
    setResult(null);
  };
  useImperativeHandle(ref, () => ({
    open: (next) => {
      start();
      setPlaced(next);
      setIsOpen(true);
    },
  }));
  const order = useVnpayOrder(placed, isOpen);
  const url = order?.vnpayPaymentUrl;

  /** `false` for what the browser must not open. */
  const shouldLoad = (next: string, isMainPage = true) => {
    if (isAppLink(next)) {
      Linking.openURL(next).catch(() =>
        sileo.error({ title: "The app is not on this phone", description: "Please choose another way to pay." }),
      );
      return false;
    }
    const back = isMainPage && url ? readVnpayReturn(next, url) : null;
    if (!back) return true;
    if (!isBack.current) {
      isBack.current = true;
      setResult(back);
      // VNPay tells the backend by itself. With this it also knows when that message was lost
      paymentApi.confirmVnpay(back.query).catch(() => {});
    }
    return false;
  };

  const content = () => {
    if (!order) return null;
    if (isCancelled(order))
      return (
        <TransferNote
          title="This order is over"
          text="Please do not pay any more. If you have paid already, the money goes to your Eatzy wallet."
          buttonText="Close"
          onButtonPress={close}
        />
      );
    if (!awaitsVnpay(order))
      return (
        <TransferPaid
          text={`We got your ${formatVnd(order.totalAmount)}. Your order is on its way to the store.`}
          onDone={close}
        />
      );
    if (result && result.code !== PAID)
      return <TransferNote {...describeFailure(result.code)} buttonText="Try again" onButtonPress={start} />;
    if (result || !url) return <Waiting text={result ? "Checking your payment..." : "Opening VNPay..."} />;
    return (
      <WebView
        source={{ uri: url }}
        style={styles.page}
        originWhitelist={ORIGINS}
        // One page at a time: a new window would have no way back
        setSupportMultipleWindows={false}
        startInLoadingState
        renderLoading={() => (
          <View className="absolute inset-0 bg-[#F8F9FA]">
            <Waiting text="Opening VNPay..." />
          </View>
        )}
        onShouldStartLoadWithRequest={(request) => shouldLoad(request.url, request.isTopFrame !== false)}
        // Android does not ask about every redirect
        onNavigationStateChange={(state) => {
          if (!isAppLink(state.url)) shouldLoad(state.url);
        }}
      />
    );
  };

  return (
    <AppModal visible={isOpen} name={name} onClose={close} height="92%" maxWidth={520} isBlurred>
      {/* The next order starts from the beginning */}
      <OnSheetAway onAway={() => setPlaced(null)} />
      <TransferHeader
        title="Pay with VNPay"
        subtitle={order ? `Order #${order.id} · ${order.restaurant?.name ?? ""}` : " "}
        closeLabel="Pay later"
        onClose={close}
      />
      <View className="flex-1">{content()}</View>
    </AppModal>
  );
}

const Waiting = ({ text }: { text: string }) => (
  <View className="flex-1 items-center justify-center gap-3 pb-16">
    <LoadingSpinner size={32} color="#9CA3AF" />
    <Text className="text-[15px] font-medium text-gray-500">{text}</Text>
  </View>
);

const styles = StyleSheet.create({ page: { flex: 1, backgroundColor: "#F8F9FA" } });

export default forwardRef(VnpaySheet);
