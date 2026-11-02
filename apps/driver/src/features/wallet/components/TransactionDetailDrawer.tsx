import React, { useEffect, useState } from "react";
import { Modal, Pressable, View } from "react-native";
import type { DriverWalletTransaction } from "@repo/types";
import { AnimatePresence, MotiView } from "@repo/ui";
import { useMobileBackHandler } from "@/hooks/useMobileBackHandler";
import { useLinkedOrder } from "../hooks/useLinkedOrder";
import TransactionInfoView from "./TransactionInfoView";
import LinkedOrderView from "./LinkedOrderView";

interface TransactionDetailDrawerProps {
  transaction: DriverWalletTransaction | null;
  open: boolean;
  onClose: () => void;
}

export default function TransactionDetailDrawer({
  transaction,
  open,
  onClose,
}: TransactionDetailDrawerProps) {
  const [view, setView] = useState<"info" | "order">("info");
  const {
    order,
    isLoading,
    fetchOrder,
    refresh: refreshOrderDetail,
    clearOrder,
  } = useLinkedOrder();

  // Layered mobile back handling: order -> info -> close
  useMobileBackHandler(open, onClose);
  useMobileBackHandler(open && view === "order", () => setView("info"));

  // Reset view and clear order when drawer closes or transaction changes
  useEffect(() => {
    if (!open) {
      const timer = setTimeout(() => {
        setView("info");
        clearOrder();
      }, 300); // Wait for exit animation
      return () => clearTimeout(timer);
    }
  }, [open, clearOrder]);

  const handleViewOrder = (orderId: number) => {
    setView("order");
    fetchOrder(orderId);
  };

  const orderId = transaction?.referenceId
    ? parseInt(transaction.referenceId.replace(/^#/, ""), 10)
    : null;

  const handleRefreshOrder = async () => {
    if (orderId && !Number.isNaN(orderId)) {
      await refreshOrderDetail(orderId);
    }
  };

  const handleModalRequestClose = () => {
    if (view === "order") {
      setView("info");
      return;
    }
    onClose();
  };

  if (!transaction && !open) return null;

  return (
    <Modal
      visible={open && Boolean(transaction)}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={handleModalRequestClose}
    >
      <View className="flex-1 justify-end bg-black/55">
        <Pressable className="flex-1" onPress={onClose} />

        {transaction && (
          <MotiView
            from={{ translateY: 640 }}
            animate={{ translateY: 0 }}
            transition={{ type: "spring", damping: 22, stiffness: 140, mass: 0.8 }}
            className="bg-white rounded-t-[40px] overflow-hidden"
            style={{
              height: "90%",
              boxShadow: "0 -8px 30px rgba(0,0,0,0.16)",
            }}
          >
            <View className="flex-1 relative overflow-hidden">
              <AnimatePresence exitBeforeEnter>
                {view === "info" ? (
                  <MotiView
                    key="tx-info"
                    from={{ translateX: -16, opacity: 0 }}
                    animate={{ translateX: 0, opacity: 1 }}
                    exit={{ translateX: -16, opacity: 0 }}
                    transition={{ type: "timing", duration: 180 }}
                    className="flex-1"
                  >
                    <TransactionInfoView
                      transaction={transaction}
                      onClose={onClose}
                      onViewOrder={handleViewOrder}
                    />
                  </MotiView>
                ) : (
                  <MotiView
                    key="tx-order"
                    from={{ translateX: 16, opacity: 0 }}
                    animate={{ translateX: 0, opacity: 1 }}
                    exit={{ translateX: 16, opacity: 0 }}
                    transition={{ type: "timing", duration: 180 }}
                    className="flex-1"
                  >
                    <LinkedOrderView
                      order={order}
                      isLoading={isLoading}
                      onRefresh={handleRefreshOrder}
                      onBack={() => setView("info")}
                      onClose={onClose}
                    />
                  </MotiView>
                )}
              </AnimatePresence>
            </View>
          </MotiView>
        )}
      </View>
    </Modal>
  );
}
