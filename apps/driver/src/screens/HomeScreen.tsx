import React, { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  StatusBar,
  Animated,
  Modal,
  Alert,
  Dimensions,
} from "react-native";
import {
  Bike,
  LocateFixed,
  Search,
  CheckCircle2,
  Phone,
  Power,
  Store,
  MapPin,
  Clock,
  DollarSign,
  AlertCircle,
} from "@repo/ui";
import { useAuthStore } from "@repo/store";
import { formatVND } from "@repo/lib";
import { useScreenAwake, SCREEN_AWAKE_TAGS } from "@repo/hooks";

const { width } = Dimensions.get("window");

interface HomeScreenProps {
  onLogout: () => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({ onLogout }) => {
  const { user, logout } = useAuthStore();
  const [isOnline, setIsOnline] = useState(true);

  // Keep screen awake while online
  useScreenAwake(isOnline, SCREEN_AWAKE_TAGS.DRIVER_ONLINE);
  const [activeOrder, setActiveOrder] = useState<any | null>(null);
  const [orderOffer, setOrderOffer] = useState<any | null>(null);
  const [countdown, setCountdown] = useState(15);
  const [deliveryStep, setDeliveryStep] = useState<1 | 2 | 3>(1);

  // Radar Animation for pulse ring
  const radarAnim = useRef(new Animated.Value(1)).current;
  const radarOpacity = useRef(new Animated.Value(0.8)).current;

  useEffect(() => {
    if (isOnline && !activeOrder) {
      const loop = Animated.loop(
        Animated.parallel([
          Animated.timing(radarAnim, {
            toValue: 2.8,
            duration: 1800,
            useNativeDriver: true,
          }),
          Animated.timing(radarOpacity, {
            toValue: 0,
            duration: 1800,
            useNativeDriver: true,
          }),
        ])
      );
      loop.start();
      return () => loop.stop();
    }
  }, [isOnline, activeOrder, radarAnim, radarOpacity]);

  // Countdown timer for incoming order offer
  useEffect(() => {
    let timer: any;
    if (orderOffer && countdown > 0) {
      timer = setInterval(() => {
        setCountdown((c) => c - 1);
      }, 1000);
    } else if (countdown === 0 && orderOffer) {
      setOrderOffer(null);
    }
    return () => clearInterval(timer);
  }, [orderOffer, countdown]);

  const triggerSimulatedOffer = () => {
    if (!isOnline) {
      Alert.alert("Chưa trực tuyến", "Vui lòng bật trạng thái trực tuyến trước khi nhận đơn!");
      return;
    }
    setCountdown(15);
    setOrderOffer({
      id: "ORD-9821",
      restaurantName: "Tokyo Sushi Omakase",
      restaurantAddress: "15 Lê Thánh Tôn, Bến Nghé, Quận 1",
      customerAddress: "Sunwah Tower, 115 Nguyễn Huệ, Quận 1",
      customerName: "Trần Anh Quân",
      distance: "2.4 km",
      earnings: 38000,
      items: ["2x Sashimi Cá Hồi", "1x Nigiri Wagyu Truffle"],
    });
  };

  const handleAcceptOffer = () => {
    setActiveOrder(orderOffer);
    setOrderOffer(null);
    setDeliveryStep(1);
  };

  const handleRejectOffer = () => {
    setOrderOffer(null);
  };

  const handleNextStep = () => {
    if (deliveryStep === 1) {
      setDeliveryStep(2);
      Alert.alert("Thông báo", "Bạn đã xác nhận đến nhà hàng lấy món.");
    } else if (deliveryStep === 2) {
      setDeliveryStep(3);
      Alert.alert("Thông báo", "Bạn đã lấy món ăn, đang trên đường giao đến khách.");
    } else if (deliveryStep === 3) {
      Alert.alert("Thành công!", "Đã giao đơn hàng thành công! Thu nhập +38.000₫ đã vào ví tài xế.");
      setActiveOrder(null);
      setDeliveryStep(1);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />

      {/* Map View Simulation Area */}
      <View style={styles.mapArea}>
        {/* Map Grid Pattern Lines */}
        <View style={styles.mapGridLineH1} />
        <View style={styles.mapGridLineH2} />
        <View style={styles.mapGridLineH3} />
        <View style={styles.mapGridLineV1} />
        <View style={styles.mapGridLineV2} />

        {/* Driver GPS Location Marker */}
        <View style={styles.driverPinContainer}>
          {isOnline && !activeOrder && (
            <Animated.View
              style={[
                styles.radarWave,
                {
                  transform: [{ scale: radarAnim }],
                  opacity: radarOpacity,
                },
              ]}
            />
          )}
          <View style={styles.driverMarkerPin}>
            <Bike size={22} color="#000000" strokeWidth={2.8} />
          </View>
        </View>

        {/* Top Header Floating Controls */}
        <View style={styles.topMapHeader}>
          <View style={[styles.statusBadgePill, isOnline ? styles.onlinePill : styles.offlinePill]}>
            <View style={[styles.statusDot, isOnline ? styles.onlineDot : styles.offlineDot]} />
            <Text style={[styles.statusBadgeText, isOnline ? styles.onlineText : styles.offlineText]}>
              {isOnline ? "ONLINE - AVAILABLE" : "OFFLINE"}
            </Text>
          </View>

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

        {/* Right Floating Quick Action Buttons */}
        <View style={styles.rightFloatingActions}>
          <TouchableOpacity
            style={styles.floatingActionBtn}
            onPress={() => Alert.alert("GPS Centered", "Đã định vị lại vị trí GPS hiện tại của bạn.")}
          >
            <LocateFixed size={22} color="#111827" strokeWidth={2.5} />
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.floatingActionBtn, styles.testOfferBtn]}
            onPress={triggerSimulatedOffer}
          >
            <Text style={styles.testOfferText}>⚡</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Bottom Driver Controls Panel */}
      <View style={styles.bottomSheet}>
        {/* If Active Order in progress */}
        {activeOrder ? (
          <View style={styles.activeOrderCard}>
            <View style={styles.orderHeaderRow}>
              <View>
                <Text style={styles.orderLabel}>ĐƠN HÀNG ĐANG GIAO</Text>
                <Text style={styles.orderCodeText}>{activeOrder.id}</Text>
              </View>
              <View style={styles.earningsBadge}>
                <Text style={styles.earningsValue}>+{formatVND(activeOrder.earnings)}</Text>
              </View>
            </View>

            {/* Stepper Status */}
            <View style={styles.stepperContainer}>
              <View style={[styles.stepItem, deliveryStep >= 1 && styles.stepActive]}>
                <Text style={[styles.stepNumber, deliveryStep >= 1 && styles.stepNumberActive]}>1</Text>
                <Text style={styles.stepTitle}>Đến quán</Text>
              </View>
              <View style={[styles.stepLine, deliveryStep >= 2 && styles.stepLineActive]} />
              <View style={[styles.stepItem, deliveryStep >= 2 && styles.stepActive]}>
                <Text style={[styles.stepNumber, deliveryStep >= 2 && styles.stepNumberActive]}>2</Text>
                <Text style={styles.stepTitle}>Lấy món</Text>
              </View>
              <View style={[styles.stepLine, deliveryStep >= 3 && styles.stepLineActive]} />
              <View style={[styles.stepItem, deliveryStep >= 3 && styles.stepActive]}>
                <Text style={[styles.stepNumber, deliveryStep >= 3 && styles.stepNumberActive]}>3</Text>
                <Text style={styles.stepTitle}>Giao xong</Text>
              </View>
            </View>

            {/* Restaurant & Customer Info */}
            <View style={styles.addressSection}>
              <View style={styles.addressRow}>
                <View style={[styles.addressDot, { backgroundColor: "#84CC16" }]} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.addressName}>{activeOrder.restaurantName}</Text>
                  <Text style={styles.addressDesc} numberOfLines={1}>{activeOrder.restaurantAddress}</Text>
                </View>
              </View>
              <View style={styles.addressRow}>
                <View style={[styles.addressDot, { backgroundColor: "#3B82F6" }]} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.addressName}>{activeOrder.customerName}</Text>
                  <Text style={styles.addressDesc} numberOfLines={1}>{activeOrder.customerAddress}</Text>
                </View>
              </View>
            </View>

            {/* Action Progression Button */}
            <TouchableOpacity
              activeOpacity={0.88}
              onPress={handleNextStep}
              style={styles.stepActionButton}
            >
              <Text style={styles.stepActionText}>
                {deliveryStep === 1
                  ? "TÔI ĐÃ ĐẾN NHÀ HÀNG"
                  : deliveryStep === 2
                  ? "TÔI ĐÃ LẤY ĐƯỢC MÓN ĂN"
                  : "HOÀN TẤT ĐƠN HÀNG (GIAO XONG)"}
              </Text>
            </TouchableOpacity>
          </View>
        ) : (
          /* Normal State: Online / Offline Toggle & Today's Summary */
          <View>
            {/* Online Toggle Switch */}
            <View style={styles.toggleRow}>
              <View>
                <Text style={styles.todayEarningsLabel}>THU NHẬP HÔM NAY</Text>
                <Text style={styles.todayEarningsValue}>420.000₫</Text>
                <Text style={styles.tripCountText}>8 chuyến hoàn thành • 100% đánh giá 5★</Text>
              </View>

              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => setIsOnline(!isOnline)}
                style={[
                  styles.onlineToggleButton,
                  isOnline ? styles.onlineBtnActive : styles.offlineBtnActive,
                ]}
              >
                <Power size={20} color={isOnline ? "#000000" : "#6B7280"} strokeWidth={3} />
                <Text style={[styles.onlineToggleText, isOnline ? styles.onlineTextActive : styles.offlineTextActive]}>
                  {isOnline ? "TRỰC TUYẾN" : "NGOẠI TUYẾN"}
                </Text>
              </TouchableOpacity>
            </View>

            {/* Searching Radar Indicator */}
            {isOnline ? (
              <View style={styles.searchingCard}>
                <View style={styles.searchingPulseIcon}>
                  <Search size={18} color="#84CC16" strokeWidth={2.8} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.searchingTitle}>Đang tìm kiếm đơn hàng...</Text>
                  <Text style={styles.searchingSubtitle}>Hệ thống sẽ rung chuông ngay khi có đơn mới</Text>
                </View>
                <TouchableOpacity
                  onPress={triggerSimulatedOffer}
                  style={styles.simulateOfferPill}
                >
                  <Text style={styles.simulateOfferText}>+ Test Đơn</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.offlineNoticeCard}>
                <AlertCircle size={20} color="#9CA3AF" />
                <Text style={styles.offlineNoticeText}>Bật trực tuyến để bắt đầu nhận đơn giao món ăn</Text>
              </View>
            )}
          </View>
        )}
      </View>

      {/* Incoming Order Offer Alert Modal */}
      {orderOffer && (
        <Modal transparent animationType="fade" visible={!!orderOffer}>
          <View style={styles.modalOverlay}>
            <View style={styles.offerModalCard}>
              {/* Countdown circle */}
              <View style={styles.countdownBadge}>
                <Text style={styles.countdownText}>{countdown}s</Text>
              </View>

              <Text style={styles.offerTag}>ĐƠN GIAO HÀNG MỚI!</Text>
              <Text style={styles.offerEarnings}>{formatVND(orderOffer.earnings)}</Text>
              <Text style={styles.offerDistance}>Khoảng cách: {orderOffer.distance}</Text>

              {/* Route details */}
              <View style={styles.offerRouteBox}>
                <View style={styles.offerRouteItem}>
                  <Store size={16} color="#84CC16" />
                  <View style={{ flex: 1, marginLeft: 8 }}>
                    <Text style={styles.offerPlaceTitle}>{orderOffer.restaurantName}</Text>
                    <Text style={styles.offerPlaceAddress} numberOfLines={1}>{orderOffer.restaurantAddress}</Text>
                  </View>
                </View>

                <View style={styles.offerRouteDivider} />

                <View style={styles.offerRouteItem}>
                  <MapPin size={16} color="#3B82F6" />
                  <View style={{ flex: 1, marginLeft: 8 }}>
                    <Text style={styles.offerPlaceTitle}>{orderOffer.customerName}</Text>
                    <Text style={styles.offerPlaceAddress} numberOfLines={1}>{orderOffer.customerAddress}</Text>
                  </View>
                </View>
              </View>

              {/* Action buttons */}
              <View style={styles.offerModalActions}>
                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={handleRejectOffer}
                  style={styles.rejectBtn}
                >
                  <Text style={styles.rejectBtnText}>Bỏ qua</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  activeOpacity={0.88}
                  onPress={handleAcceptOffer}
                  style={styles.acceptBtn}
                >
                  <Text style={styles.acceptBtnText}>NHẬN ĐƠN NGAY</Text>
                </TouchableOpacity>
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
  mapArea: {
    flex: 1,
    backgroundColor: "#13161C",
    position: "relative",
  },
  mapGridLineH1: {
    position: "absolute",
    top: "25%",
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: "rgba(255, 255, 255, 0.05)",
  },
  mapGridLineH2: {
    position: "absolute",
    top: "50%",
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: "rgba(255, 255, 255, 0.05)",
  },
  mapGridLineH3: {
    position: "absolute",
    top: "75%",
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: "rgba(255, 255, 255, 0.05)",
  },
  mapGridLineV1: {
    position: "absolute",
    left: "33%",
    top: 0,
    bottom: 0,
    width: 1,
    backgroundColor: "rgba(255, 255, 255, 0.05)",
  },
  mapGridLineV2: {
    position: "absolute",
    left: "66%",
    top: 0,
    bottom: 0,
    width: 1,
    backgroundColor: "rgba(255, 255, 255, 0.05)",
  },
  driverPinContainer: {
    position: "absolute",
    top: "40%",
    left: "50%",
    marginLeft: -28,
    marginTop: -28,
    width: 56,
    height: 56,
    alignItems: "center",
    justifyContent: "center",
  },
  radarWave: {
    position: "absolute",
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: "rgba(132, 204, 22, 0.35)",
  },
  driverMarkerPin: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: "#84CC16",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#84CC16",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.45,
    shadowRadius: 14,
    elevation: 8,
    borderWidth: 3,
    borderColor: "#FFFFFF",
  },
  topMapHeader: {
    position: "absolute",
    top: 50,
    left: 20,
    right: 20,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    zIndex: 10,
  },
  statusBadgePill: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 999,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 4,
  },
  onlinePill: {
    backgroundColor: "#1A2E12",
    borderWidth: 1,
    borderColor: "#84CC16",
  },
  offlinePill: {
    backgroundColor: "#1F2937",
    borderWidth: 1,
    borderColor: "#4B5563",
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 8,
  },
  onlineDot: {
    backgroundColor: "#84CC16",
  },
  offlineDot: {
    backgroundColor: "#9CA3AF",
  },
  statusBadgeText: {
    fontSize: 11,
    fontWeight: "900",
    letterSpacing: 1,
  },
  onlineText: {
    color: "#84CC16",
  },
  offlineText: {
    color: "#9CA3AF",
  },
  logoutBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "rgba(255, 255, 255, 0.1)",
    alignItems: "center",
    justifyContent: "center",
  },
  rightFloatingActions: {
    position: "absolute",
    right: 20,
    bottom: 24,
    gap: 12,
    zIndex: 10,
  },
  floatingActionBtn: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 6,
  },
  testOfferBtn: {
    backgroundColor: "#84CC16",
  },
  testOfferText: {
    fontSize: 22,
  },
  bottomSheet: {
    backgroundColor: "#181A20",
    borderTopLeftRadius: 36,
    borderTopRightRadius: 36,
    paddingHorizontal: 24,
    paddingTop: 24,
    paddingBottom: 36,
    borderTopWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
  },
  toggleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  todayEarningsLabel: {
    fontSize: 10,
    fontWeight: "900",
    color: "#9CA3AF",
    letterSpacing: 1.2,
  },
  todayEarningsValue: {
    fontSize: 26,
    fontWeight: "900",
    color: "#FFFFFF",
    marginTop: 2,
  },
  tripCountText: {
    fontSize: 11,
    fontWeight: "600",
    color: "#6B7280",
    marginTop: 2,
  },
  onlineToggleButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderRadius: 24,
    gap: 8,
  },
  onlineBtnActive: {
    backgroundColor: "#84CC16",
    shadowColor: "#84CC16",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 4,
  },
  offlineBtnActive: {
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.15)",
  },
  onlineToggleText: {
    fontSize: 12,
    fontWeight: "900",
    letterSpacing: 1,
  },
  onlineTextActive: {
    color: "#000000",
  },
  offlineTextActive: {
    color: "#9CA3AF",
  },
  searchingCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(132, 204, 22, 0.08)",
    borderWidth: 1,
    borderColor: "rgba(132, 204, 22, 0.25)",
    borderRadius: 20,
    padding: 16,
    marginTop: 20,
    gap: 12,
  },
  searchingPulseIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(132, 204, 22, 0.15)",
    alignItems: "center",
    justifyContent: "center",
  },
  searchingTitle: {
    fontSize: 13,
    fontWeight: "900",
    color: "#FFFFFF",
  },
  searchingSubtitle: {
    fontSize: 11,
    color: "#9CA3AF",
    marginTop: 2,
  },
  simulateOfferPill: {
    backgroundColor: "#84CC16",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  simulateOfferText: {
    fontSize: 11,
    fontWeight: "900",
    color: "#000000",
  },
  offlineNoticeCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255, 255, 255, 0.04)",
    borderRadius: 18,
    padding: 16,
    marginTop: 20,
    gap: 12,
  },
  offlineNoticeText: {
    fontSize: 12,
    color: "#9CA3AF",
    fontWeight: "600",
    flex: 1,
  },
  activeOrderCard: {},
  orderHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  orderLabel: {
    fontSize: 10,
    fontWeight: "900",
    color: "#84CC16",
    letterSpacing: 1.5,
  },
  orderCodeText: {
    fontSize: 20,
    fontWeight: "900",
    color: "#FFFFFF",
    marginTop: 2,
  },
  earningsBadge: {
    backgroundColor: "rgba(132, 204, 22, 0.15)",
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 12,
  },
  earningsValue: {
    fontSize: 15,
    fontWeight: "900",
    color: "#84CC16",
  },
  stepperContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginVertical: 18,
    paddingHorizontal: 10,
  },
  stepItem: {
    alignItems: "center",
  },
  stepActive: {},
  stepNumber: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "rgba(255, 255, 255, 0.1)",
    textAlign: "center",
    lineHeight: 28,
    fontSize: 12,
    fontWeight: "900",
    color: "#9CA3AF",
  },
  stepNumberActive: {
    backgroundColor: "#84CC16",
    color: "#000000",
  },
  stepTitle: {
    fontSize: 10,
    fontWeight: "800",
    color: "#9CA3AF",
    marginTop: 4,
    letterSpacing: 0.5,
  },
  stepLine: {
    flex: 1,
    height: 2,
    backgroundColor: "rgba(255, 255, 255, 0.1)",
    marginHorizontal: 8,
    marginBottom: 16,
  },
  stepLineActive: {
    backgroundColor: "#84CC16",
  },
  addressSection: {
    backgroundColor: "rgba(255, 255, 255, 0.04)",
    borderRadius: 18,
    padding: 16,
    gap: 12,
  },
  addressRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  addressDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  addressName: {
    fontSize: 13,
    fontWeight: "800",
    color: "#FFFFFF",
  },
  addressDesc: {
    fontSize: 11,
    color: "#9CA3AF",
    marginTop: 2,
  },
  stepActionButton: {
    height: 56,
    backgroundColor: "#84CC16",
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 18,
  },
  stepActionText: {
    fontSize: 13,
    fontWeight: "900",
    color: "#000000",
    letterSpacing: 1.2,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.75)",
    justifyContent: "center",
    padding: 24,
  },
  offerModalCard: {
    backgroundColor: "#181A20",
    borderRadius: 32,
    padding: 24,
    borderWidth: 2,
    borderColor: "#84CC16",
    alignItems: "center",
  },
  countdownBadge: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "rgba(132, 204, 22, 0.2)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
    borderWidth: 2,
    borderColor: "#84CC16",
  },
  countdownText: {
    fontSize: 16,
    fontWeight: "900",
    color: "#84CC16",
  },
  offerTag: {
    fontSize: 11,
    fontWeight: "900",
    color: "#84CC16",
    letterSpacing: 2,
  },
  offerEarnings: {
    fontSize: 34,
    fontWeight: "900",
    color: "#FFFFFF",
    marginTop: 4,
  },
  offerDistance: {
    fontSize: 12,
    fontWeight: "700",
    color: "#9CA3AF",
    marginTop: 2,
  },
  offerRouteBox: {
    width: "100%",
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    borderRadius: 20,
    padding: 16,
    marginVertical: 20,
  },
  offerRouteItem: {
    flexDirection: "row",
    alignItems: "center",
  },
  offerPlaceTitle: {
    fontSize: 13,
    fontWeight: "800",
    color: "#FFFFFF",
  },
  offerPlaceAddress: {
    fontSize: 11,
    color: "#9CA3AF",
    marginTop: 2,
  },
  offerRouteDivider: {
    height: 1,
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    marginVertical: 12,
  },
  offerModalActions: {
    flexDirection: "row",
    width: "100%",
    gap: 12,
  },
  rejectBtn: {
    flex: 1,
    height: 52,
    borderRadius: 18,
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    alignItems: "center",
    justifyContent: "center",
  },
  rejectBtnText: {
    fontSize: 13,
    fontWeight: "800",
    color: "#9CA3AF",
  },
  acceptBtn: {
    flex: 2,
    height: 52,
    borderRadius: 18,
    backgroundColor: "#84CC16",
    alignItems: "center",
    justifyContent: "center",
  },
  acceptBtnText: {
    fontSize: 13,
    fontWeight: "900",
    color: "#000000",
    letterSpacing: 1,
  },
});
