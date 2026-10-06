import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Modal,
  Alert,
  StatusBar,
  RefreshControl,
} from "react-native";
import {
  ClipboardList,
  ChefHat,
  Bike,
  Power,
  CheckCircle2,
  X,
  AlertCircle,
  Clock,
  Store,
} from "@repo/ui";
import { useAuthStore } from "@repo/store";
import { mockDb } from "@repo/mock";
import { formatVND } from "@repo/lib";
import { useScreenAwake, SCREEN_AWAKE_TAGS } from "@repo/hooks";

interface OrdersScreenProps {
  onLogout: () => void;
}

export const OrdersScreen: React.FC<OrdersScreenProps> = ({ onLogout }) => {
  const { user, logout } = useAuthStore();
  const [isOpen, setIsOpen] = useState(true);

  // Keep screen awake while restaurant is open (KDS mode)
  useScreenAwake(isOpen, SCREEN_AWAKE_TAGS.RESTAURANT_KDS_OPEN);
  const [activeTab, setActiveTab] = useState<"pending" | "inprogress" | "waiting">("pending");
  const [orders, setOrders] = useState<any[]>([]);
  const [selectedOrder, setSelectedOrder] = useState<any | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  useEffect(() => {
    loadOrders();
  }, []);

  const loadOrders = () => {
    const rawOrders = mockDb.getMyRestaurantOrders() || [];
    if (rawOrders.length > 0) {
      setOrders(rawOrders);
    } else {
      // Default fallback mock orders
      setOrders([
        {
          id: "1001",
          orderCode: "ORD-1001",
          status: "PENDING_CONFIRMATION",
          createdAt: new Date().toISOString(),
          customerName: "Nguyễn Hải Đăng",
          customerPhone: "0901234567",
          deliveryAddress: "123 Lê Duẩn, Bến Nghé, Quận 1",
          note: "Giao trước 12h30, không bỏ đá vào trà sữa nhé quán",
          total: 245000,
          items: [
            { id: 1, name: "Sashimi Cá Hồi Tươi (5 miếng)", quantity: 2, price: 95000 },
            { id: 2, name: "Trà Đào Cam Sả", quantity: 1, price: 55000 },
          ],
        },
        {
          id: "1002",
          orderCode: "ORD-1002",
          status: "IN_PROGRESS",
          createdAt: new Date(Date.now() - 15 * 60000).toISOString(),
          customerName: "Lê Phương Thảo",
          customerPhone: "0918765432",
          deliveryAddress: "Landmark 81, Vinhomes Central Park",
          note: "Cho xin thêm tương ớt và mù tạt",
          total: 380000,
          items: [
            { id: 3, name: "Nigiri Bò Wagyu Truffle", quantity: 2, price: 150000 },
            { id: 4, name: "Miso Soup Nhật Bản", quantity: 2, price: 40000 },
          ],
        },
        {
          id: "1003",
          orderCode: "ORD-1003",
          status: "WAITING_FOR_DRIVER",
          createdAt: new Date(Date.now() - 30 * 60000).toISOString(),
          customerName: "Hoàng Minh Tuấn",
          customerPhone: "0982345678",
          deliveryAddress: "Bitexco Financial Tower, Q1",
          total: 195000,
          items: [
            { id: 5, name: "Cơm Lươn Nhật Unagi Don", quantity: 1, price: 195000 },
          ],
        },
      ]);
    }
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    setTimeout(() => {
      loadOrders();
      setIsRefreshing(false);
    }, 500);
  };

  const pendingOrders = orders.filter(
    (o) => o.status === "PENDING" || o.status === "PENDING_CONFIRMATION"
  );
  const inProgressOrders = orders.filter(
    (o) => o.status === "IN_PROGRESS" || o.status === "PREPARING"
  );
  const waitingOrders = orders.filter(
    (o) => o.status === "WAITING_FOR_DRIVER" || o.status === "READY"
  );

  const displayedOrders =
    activeTab === "pending"
      ? pendingOrders
      : activeTab === "inprogress"
      ? inProgressOrders
      : waitingOrders;

  const handleToggleStore = () => {
    const nextState = !isOpen;
    Alert.alert(
      nextState ? "Mở quán nhận đơn" : "Đóng quán tạm thời",
      nextState
        ? "Quán sẽ chuyển sang trạng thái mở cửa và bắt đầu nhận đơn từ khách hàng."
        : "Quán sẽ tạm ngừng nhận đơn đặt món mới. Bạn có chắc chắn muốn đóng?",
      [
        { text: "Hủy", style: "cancel" },
        {
          text: nextState ? "Mở quán ngay" : "Xác nhận đóng",
          onPress: () => setIsOpen(nextState),
        },
      ]
    );
  };

  // Order Actions
  const handleConfirmOrder = (orderId: string) => {
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, status: "IN_PROGRESS" } : o))
    );
    setSelectedOrder(null);
    Alert.alert("Thành công!", "Đã xác nhận đơn hàng! Đơn đã chuyển sang tab Đang chuẩn bị.");
  };

  const handleRejectOrder = (orderId: string) => {
    Alert.alert("Từ chối đơn", "Bạn có chắc chắn muốn từ chối đơn hàng này?", [
      { text: "Không", style: "cancel" },
      {
        text: "Từ chối",
        style: "destructive",
        onPress: () => {
          setOrders((prev) => prev.filter((o) => o.id !== orderId));
          setSelectedOrder(null);
        },
      },
    ]);
  };

  const handleMarkAsReady = (orderId: string) => {
    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId ? { ...o, status: "WAITING_FOR_DRIVER" } : o
      )
    );
    setSelectedOrder(null);
    Alert.alert("Báo món xong!", "Đã thông báo món ăn đã nấu xong, đang gọi tài xế đến lấy.");
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />

      {/* Top Merchant Header */}
      <View style={styles.header}>
        <View>
          <View style={styles.restaurantTagRow}>
            <Store size={14} color="#84CC16" />
            <Text style={styles.restaurantTagName}>TOKYO SUSHI OMAKASE</Text>
          </View>
          <Text style={styles.headerTitle}>CURRENT ORDERS</Text>
        </View>

        <View style={styles.headerActions}>
          {/* Store Open/Close Button */}
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={handleToggleStore}
            style={[styles.storeStatusBtn, isOpen ? styles.storeOpenBtn : styles.storeClosedBtn]}
          >
            <Power size={16} color={isOpen ? "#000000" : "#6B7280"} strokeWidth={3} />
            <Text style={[styles.storeStatusText, isOpen ? styles.storeOpenText : styles.storeClosedText]}>
              {isOpen ? "OPEN" : "CLOSED"}
            </Text>
          </TouchableOpacity>

          {/* Logout */}
          <TouchableOpacity
            style={styles.logoutBtn}
            onPress={() => {
              logout();
              onLogout();
            }}
          >
            <Power size={18} color="#FB4141" strokeWidth={2.5} />
          </TouchableOpacity>
        </View>
      </View>

      {/* 3 Status Tabs Matching Eatzy Web */}
      <View style={styles.tabContainer}>
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => setActiveTab("pending")}
          style={[styles.tabButton, activeTab === "pending" && styles.tabButtonActive]}
        >
          <Text style={[styles.tabLabel, activeTab === "pending" && styles.tabLabelActive]}>
            Pending
          </Text>
          <View style={[styles.badgePill, { backgroundColor: "#F59E0B" }]}>
            <Text style={styles.badgePillText}>{pendingOrders.length}</Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => setActiveTab("inprogress")}
          style={[styles.tabButton, activeTab === "inprogress" && styles.tabButtonActive]}
        >
          <Text style={[styles.tabLabel, activeTab === "inprogress" && styles.tabLabelActive]}>
            In Progress
          </Text>
          <View style={[styles.badgePill, { backgroundColor: "#3B82F6" }]}>
            <Text style={styles.badgePillText}>{inProgressOrders.length}</Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => setActiveTab("waiting")}
          style={[styles.tabButton, activeTab === "waiting" && styles.tabButtonActive]}
        >
          <Text style={[styles.tabLabel, activeTab === "waiting" && styles.tabLabelActive]}>
            Waiting
          </Text>
          <View style={[styles.badgePill, { backgroundColor: "#84CC16" }]}>
            <Text style={[styles.badgePillText, { color: "#000000" }]}>{waitingOrders.length}</Text>
          </View>
        </TouchableOpacity>
      </View>

      {/* Orders List */}
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.orderListContent}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
            tintColor="#84CC16"
            colors={["#84CC16"]}
          />
        }
      >
        {displayedOrders.length === 0 ? (
          <View style={styles.emptyContainer}>
            <View style={styles.emptyIconBadge}>
              <ClipboardList size={32} color="#6B7280" strokeWidth={1.5} />
            </View>
            <Text style={styles.emptyTitle}>Không có đơn hàng nào</Text>
            <Text style={styles.emptyDesc}>
              {activeTab === "pending"
                ? "Các đơn hàng mới cần xác nhận sẽ xuất hiện tại đây."
                : activeTab === "inprogress"
                ? "Các đơn quán đang chuẩn bị nấu sẽ hiển thị ở mục này."
                : "Các đơn đã nấu xong đang đợi tài xế đến nhận."}
            </Text>
          </View>
        ) : (
          displayedOrders.map((order) => {
            const isPending = activeTab === "pending";
            const isInProgress = activeTab === "inprogress";

            return (
              <TouchableOpacity
                key={order.id}
                activeOpacity={0.88}
                onPress={() => setSelectedOrder(order)}
                style={styles.orderCard}
              >
                {/* Order Top Bar */}
                <View style={styles.orderCardHeader}>
                  <View style={styles.orderCodeBadge}>
                    <Text style={styles.orderCodeText}>#{order.orderCode || order.id}</Text>
                  </View>
                  <View style={styles.orderTimeRow}>
                    <Clock size={12} color="#9CA3AF" />
                    <Text style={styles.orderTimeText}>5 phút trước</Text>
                  </View>
                </View>

                {/* Customer name & Total */}
                <View style={styles.customerRow}>
                  <Text style={styles.customerName}>{order.customerName}</Text>
                  <Text style={styles.orderTotalText}>{formatVND(order.total)}</Text>
                </View>

                {/* Items Summary */}
                <View style={styles.itemsSummaryBox}>
                  {order.items?.map((it: any, i: number) => (
                    <Text key={i} style={styles.itemSummaryText} numberOfLines={1}>
                      • {it.quantity}x {it.name}
                    </Text>
                  ))}
                  {order.note && (
                    <Text style={styles.noteSnippet} numberOfLines={1}>
                      Ghi chú: {order.note}
                    </Text>
                  )}
                </View>

                {/* Card Quick Action */}
                <View style={styles.cardActionsRow}>
                  <TouchableOpacity
                    style={styles.viewDetailLink}
                    onPress={() => setSelectedOrder(order)}
                  >
                    <Text style={styles.viewDetailText}>CHI TIẾT ĐƠN</Text>
                  </TouchableOpacity>

                  {isPending && (
                    <TouchableOpacity
                      activeOpacity={0.85}
                      style={styles.confirmMiniBtn}
                      onPress={() => handleConfirmOrder(order.id)}
                    >
                      <Text style={styles.confirmMiniText}>XÁC NHẬN ĐƠN</Text>
                    </TouchableOpacity>
                  )}

                  {isInProgress && (
                    <TouchableOpacity
                      activeOpacity={0.85}
                      style={styles.readyMiniBtn}
                      onPress={() => handleMarkAsReady(order.id)}
                    >
                      <Text style={styles.readyMiniText}>BÁO XONG MÓN</Text>
                    </TouchableOpacity>
                  )}
                </View>
              </TouchableOpacity>
            );
          })
        )}
      </ScrollView>

      {/* Order Details Modal Bottom Sheet */}
      {selectedOrder && (
        <Modal transparent animationType="slide" visible={!!selectedOrder}>
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <View>
                  <Text style={styles.modalOrderCode}>
                    ĐƠN #{selectedOrder.orderCode || selectedOrder.id}
                  </Text>
                  <Text style={styles.modalCustomerName}>{selectedOrder.customerName}</Text>
                </View>
                <TouchableOpacity
                  onPress={() => setSelectedOrder(null)}
                  style={styles.modalCloseBtn}
                >
                  <X size={20} color="#FFFFFF" strokeWidth={2.5} />
                </TouchableOpacity>
              </View>

              <ScrollView showsVerticalScrollIndicator={false} style={styles.modalBody}>
                {/* Customer Address & Note */}
                <View style={styles.modalSectionBox}>
                  <Text style={styles.modalSectionLabel}>ĐỊA CHỈ GIAO</Text>
                  <Text style={styles.modalAddressText}>{selectedOrder.deliveryAddress}</Text>

                  {selectedOrder.note && (
                    <View style={styles.modalNoteBox}>
                      <Text style={styles.modalNoteLabel}>Ghi chú khách hàng:</Text>
                      <Text style={styles.modalNoteText}>{selectedOrder.note}</Text>
                    </View>
                  )}
                </View>

                {/* Items List */}
                <View style={styles.modalSectionBox}>
                  <Text style={styles.modalSectionLabel}>DANH SÁCH MÓN ĂN</Text>
                  {selectedOrder.items?.map((it: any, i: number) => (
                    <View key={i} style={styles.modalItemRow}>
                      <View style={styles.itemQtyCircle}>
                        <Text style={styles.itemQtyText}>{it.quantity}x</Text>
                      </View>
                      <Text style={styles.modalItemName} numberOfLines={1}>
                        {it.name}
                      </Text>
                      <Text style={styles.modalItemPrice}>{formatVND(it.price * it.quantity)}</Text>
                    </View>
                  ))}

                  <View style={styles.modalTotalRow}>
                    <Text style={styles.modalTotalLabel}>TỔNG TIỀN ĐƠN HÀNG</Text>
                    <Text style={styles.modalTotalValue}>{formatVND(selectedOrder.total)}</Text>
                  </View>
                </View>
              </ScrollView>

              {/* Bottom Actions */}
              <View style={styles.modalFooterActions}>
                {selectedOrder.status === "PENDING_CONFIRMATION" || selectedOrder.status === "PENDING" ? (
                  <>
                    <TouchableOpacity
                      activeOpacity={0.85}
                      onPress={() => handleRejectOrder(selectedOrder.id)}
                      style={styles.modalRejectBtn}
                    >
                      <Text style={styles.modalRejectText}>TỪ CHỐI</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      activeOpacity={0.88}
                      onPress={() => handleConfirmOrder(selectedOrder.id)}
                      style={styles.modalConfirmBtn}
                    >
                      <Text style={styles.modalConfirmText}>XÁC NHẬN NHẬN ĐƠN</Text>
                    </TouchableOpacity>
                  </>
                ) : selectedOrder.status === "IN_PROGRESS" ? (
                  <TouchableOpacity
                    activeOpacity={0.88}
                    onPress={() => handleMarkAsReady(selectedOrder.id)}
                    style={styles.modalFullReadyBtn}
                  >
                    <Text style={styles.modalFullReadyText}>BÁO ĐÃ NẤU XONG (GỌI TÀI XẾ)</Text>
                  </TouchableOpacity>
                ) : (
                  <View style={styles.modalWaitingInfo}>
                    <Bike size={18} color="#84CC16" />
                    <Text style={styles.modalWaitingText}>Đang chờ tài xế đến lấy món...</Text>
                  </View>
                )}
              </View>
            </View>
          </View>
        </Modal>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0F1014",
  },
  header: {
    paddingTop: 50,
    paddingHorizontal: 20,
    paddingBottom: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#14161A",
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255, 255, 255, 0.08)",
  },
  restaurantTagRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 4,
  },
  restaurantTagName: {
    fontSize: 10,
    fontWeight: "900",
    color: "#84CC16",
    letterSpacing: 1.2,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: "900",
    color: "#FFFFFF",
    letterSpacing: -0.5,
  },
  headerActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  storeStatusBtn: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    gap: 6,
  },
  storeOpenBtn: {
    backgroundColor: "#84CC16",
  },
  storeClosedBtn: {
    backgroundColor: "rgba(255, 255, 255, 0.1)",
  },
  storeStatusText: {
    fontSize: 12,
    fontWeight: "900",
    letterSpacing: 1,
  },
  storeOpenText: {
    color: "#000000",
  },
  storeClosedText: {
    color: "#9CA3AF",
  },
  logoutBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "rgba(251, 65, 65, 0.12)",
    alignItems: "center",
    justifyContent: "center",
  },
  tabContainer: {
    flexDirection: "row",
    backgroundColor: "#181A20",
    marginHorizontal: 16,
    marginTop: 16,
    borderRadius: 24,
    padding: 4,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.06)",
  },
  tabButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 10,
    borderRadius: 20,
    gap: 6,
  },
  tabButtonActive: {
    backgroundColor: "rgba(255, 255, 255, 0.12)",
  },
  tabLabel: {
    fontSize: 12,
    fontWeight: "800",
    color: "#9CA3AF",
  },
  tabLabelActive: {
    color: "#FFFFFF",
  },
  badgePill: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 10,
  },
  badgePillText: {
    fontSize: 10,
    fontWeight: "900",
    color: "#FFFFFF",
  },
  orderListContent: {
    padding: 16,
    paddingBottom: 40,
    gap: 14,
  },
  orderCard: {
    backgroundColor: "#181A20",
    borderRadius: 24,
    padding: 18,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
  },
  orderCardHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  orderCodeBadge: {
    backgroundColor: "rgba(132, 204, 22, 0.15)",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  orderCodeText: {
    fontSize: 12,
    fontWeight: "900",
    color: "#84CC16",
    letterSpacing: 1,
  },
  orderTimeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  orderTimeText: {
    fontSize: 11,
    color: "#9CA3AF",
    fontWeight: "600",
  },
  customerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 12,
  },
  customerName: {
    fontSize: 16,
    fontWeight: "900",
    color: "#FFFFFF",
  },
  orderTotalText: {
    fontSize: 16,
    fontWeight: "900",
    color: "#84CC16",
  },
  itemsSummaryBox: {
    backgroundColor: "rgba(255, 255, 255, 0.03)",
    borderRadius: 14,
    padding: 12,
    marginVertical: 12,
    gap: 4,
  },
  itemSummaryText: {
    fontSize: 12,
    color: "#D1D5DB",
    fontWeight: "600",
  },
  noteSnippet: {
    fontSize: 11,
    color: "#F59E0B",
    fontStyle: "italic",
    marginTop: 4,
  },
  cardActionsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 4,
  },
  viewDetailLink: {
    paddingVertical: 6,
  },
  viewDetailText: {
    fontSize: 11,
    fontWeight: "900",
    color: "#9CA3AF",
    letterSpacing: 1,
  },
  confirmMiniBtn: {
    backgroundColor: "#F59E0B",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 14,
  },
  confirmMiniText: {
    fontSize: 11,
    fontWeight: "900",
    color: "#FFFFFF",
    letterSpacing: 1,
  },
  readyMiniBtn: {
    backgroundColor: "#84CC16",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 14,
  },
  readyMiniText: {
    fontSize: 11,
    fontWeight: "900",
    color: "#000000",
    letterSpacing: 1,
  },
  emptyContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 80,
    paddingHorizontal: 32,
  },
  emptyIconBadge: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "rgba(255, 255, 255, 0.06)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: "900",
    color: "#FFFFFF",
  },
  emptyDesc: {
    fontSize: 12,
    color: "#6B7280",
    textAlign: "center",
    marginTop: 6,
    lineHeight: 18,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.8)",
    justifyContent: "flex-end",
  },
  modalContent: {
    backgroundColor: "#181A20",
    borderTopLeftRadius: 36,
    borderTopRightRadius: 36,
    maxHeight: "85%",
    paddingBottom: 40,
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 24,
    paddingTop: 24,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255, 255, 255, 0.08)",
  },
  modalOrderCode: {
    fontSize: 11,
    fontWeight: "900",
    color: "#84CC16",
    letterSpacing: 1.5,
  },
  modalCustomerName: {
    fontSize: 22,
    fontWeight: "900",
    color: "#FFFFFF",
    marginTop: 2,
  },
  modalCloseBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(255, 255, 255, 0.1)",
    alignItems: "center",
    justifyContent: "center",
  },
  modalBody: {
    paddingHorizontal: 24,
    paddingVertical: 16,
  },
  modalSectionBox: {
    backgroundColor: "rgba(255, 255, 255, 0.04)",
    borderRadius: 20,
    padding: 16,
    marginBottom: 16,
  },
  modalSectionLabel: {
    fontSize: 10,
    fontWeight: "900",
    color: "#6B7280",
    letterSpacing: 1.5,
    marginBottom: 8,
  },
  modalAddressText: {
    fontSize: 13,
    color: "#FFFFFF",
    fontWeight: "600",
  },
  modalNoteBox: {
    backgroundColor: "rgba(245, 158, 11, 0.12)",
    padding: 10,
    borderRadius: 12,
    marginTop: 10,
  },
  modalNoteLabel: {
    fontSize: 10,
    fontWeight: "800",
    color: "#F59E0B",
  },
  modalNoteText: {
    fontSize: 12,
    color: "#FCD34D",
    marginTop: 2,
  },
  modalItemRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255, 255, 255, 0.05)",
  },
  itemQtyCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "rgba(255, 255, 255, 0.1)",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
  },
  itemQtyText: {
    fontSize: 11,
    fontWeight: "900",
    color: "#FFFFFF",
  },
  modalItemName: {
    flex: 1,
    fontSize: 13,
    fontWeight: "700",
    color: "#FFFFFF",
    marginRight: 10,
  },
  modalItemPrice: {
    fontSize: 13,
    fontWeight: "900",
    color: "#D1D5DB",
  },
  modalTotalRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "rgba(255, 255, 255, 0.1)",
  },
  modalTotalLabel: {
    fontSize: 11,
    fontWeight: "900",
    color: "#9CA3AF",
    letterSpacing: 1,
  },
  modalTotalValue: {
    fontSize: 20,
    fontWeight: "900",
    color: "#84CC16",
  },
  modalFooterActions: {
    flexDirection: "row",
    paddingHorizontal: 24,
    paddingTop: 8,
    gap: 12,
  },
  modalRejectBtn: {
    flex: 1,
    height: 54,
    borderRadius: 18,
    backgroundColor: "rgba(251, 65, 65, 0.15)",
    alignItems: "center",
    justifyContent: "center",
  },
  modalRejectText: {
    fontSize: 12,
    fontWeight: "900",
    color: "#FB4141",
    letterSpacing: 1,
  },
  modalConfirmBtn: {
    flex: 2,
    height: 54,
    borderRadius: 18,
    backgroundColor: "#F59E0B",
    alignItems: "center",
    justifyContent: "center",
  },
  modalConfirmText: {
    fontSize: 12,
    fontWeight: "900",
    color: "#FFFFFF",
    letterSpacing: 1,
  },
  modalFullReadyBtn: {
    flex: 1,
    height: 54,
    borderRadius: 18,
    backgroundColor: "#84CC16",
    alignItems: "center",
    justifyContent: "center",
  },
  modalFullReadyText: {
    fontSize: 12,
    fontWeight: "900",
    color: "#000000",
    letterSpacing: 1.2,
  },
  modalWaitingInfo: {
    flex: 1,
    height: 54,
    borderRadius: 18,
    backgroundColor: "rgba(132, 204, 22, 0.12)",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  modalWaitingText: {
    fontSize: 12,
    fontWeight: "800",
    color: "#84CC16",
  },
});
