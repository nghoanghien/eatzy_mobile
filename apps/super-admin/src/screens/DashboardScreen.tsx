import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  StatusBar,
  Alert,
  Dimensions,
} from "react-native";

const { width } = Dimensions.get("window");
import {
  TrendingUp,
  Users,
  Store,
  Bike,
  ShoppingBag,
  DollarSign,
  Power,
  RefreshCcw,
  CheckCircle2,
  AlertCircle,
  ChevronRight,
  ShieldCheck,
} from "@repo/ui";
import { useAuthStore } from "@repo/store";
import { mockDb } from "@repo/mock";
import { formatVND } from "@repo/lib";

interface DashboardScreenProps {
  onLogout: () => void;
}

export const DashboardScreen: React.FC<DashboardScreenProps> = ({ onLogout }) => {
  const { user, logout } = useAuthStore();
  const [isRefreshing, setIsRefreshing] = useState(false);

  // System stats from mockDb or default
  const [stats, setStats] = useState({
    activeOrders: 142,
    activeOrdersChange: "+12.5%",
    totalRestaurants: 86,
    onlineRestaurants: 72,
    activeDrivers: 320,
    availableDrivers: 215,
    totalCustomers: 14850,
    newCustomersToday: "+180",
    grossRevenue: 850000000,
    netCommission: 127500000,
    avgTicket: 185000,
  });

  const [topRestaurants, setTopRestaurants] = useState<any[]>([]);
  const [recentActivities, setRecentActivities] = useState<any[]>([]);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = () => {
    const allRest = mockDb.getAllRestaurants()?.result || [];
    setTopRestaurants(
      allRest.slice(0, 4).map((r, i) => ({
        id: r.id,
        name: r.name,
        orders: 120 + i * 45,
        rating: 4.8 + (i % 3) * 0.1,
        revenue: (Number(r.id || 1) * 1250000),
      }))
    );

    setRecentActivities([
      {
        id: 1,
        title: "Kích hoạt đối tác nhà hàng mới",
        desc: "Tokyo Sushi Omakase - Chi nhánh Quận 2 đã hoàn tất KYC",
        time: "10 phút trước",
        type: "store",
      },
      {
        id: 2,
        title: "Thanh toán ví tài xế tự động",
        desc: "Đã chi trả 4.250.000₫ cho 12 tài xế qua VietQR",
        time: "25 phút trước",
        type: "wallet",
      },
      {
        id: 3,
        title: "Cập nhật tham số hệ thống",
        desc: "Phí dịch vụ giờ cao điểm (Peak Surcharge) điều chỉnh thành 8.000₫",
        time: "1 giờ trước",
        type: "config",
      },
    ]);
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    setTimeout(() => {
      loadDashboardData();
      setIsRefreshing(false);
    }, 600);
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />

      {/* Super Admin Top Header */}
      <View style={styles.header}>
        <View>
          <View style={styles.adminTagRow}>
            <ShieldCheck size={14} color="#84CC16" />
            <Text style={styles.adminTagText}>ROOT EXECUTIVE CONSOLE</Text>
          </View>
          <Text style={styles.headerTitle}>HỆ THỐNG TOÀN DIỆN</Text>
        </View>

        <View style={styles.headerActions}>
          <TouchableOpacity
            style={styles.headerBtn}
            onPress={handleRefresh}
          >
            <RefreshCcw size={18} color="#FFFFFF" strokeWidth={2.5} />
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.headerBtn, styles.logoutBtn]}
            onPress={() => {
              logout();
              onLogout();
            }}
          >
            <Power size={18} color="#FB4141" strokeWidth={2.5} />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
            tintColor="#84CC16"
            colors={["#84CC16"]}
          />
        }
      >
        {/* Subtitle Banner */}
        <View style={styles.bannerBox}>
          <Text style={styles.bannerGreeting}>Xin chào, Super Admin!</Text>
          <Text style={styles.bannerSubtitle}>
            Tất cả hệ thống dịch vụ (Microservices, Socket Gateway, POS Database) đang hoạt động ổn định 99.98% SLA.
          </Text>
        </View>

        {/* 4 KPI Grid Cards */}
        <View style={styles.kpiGrid}>
          {/* Card 1: Active Orders */}
          <View style={styles.kpiCard}>
            <View style={styles.kpiHeaderRow}>
              <View style={[styles.kpiIconBadge, { backgroundColor: "rgba(132, 204, 22, 0.15)" }]}>
                <ShoppingBag size={18} color="#84CC16" strokeWidth={2.5} />
              </View>
              <Text style={styles.kpiGrowthPositive}>{stats.activeOrdersChange}</Text>
            </View>
            <Text style={styles.kpiValue}>{stats.activeOrders}</Text>
            <Text style={styles.kpiLabel}>Đơn hàng đang xử lý</Text>
          </View>

          {/* Card 2: Restaurants */}
          <View style={styles.kpiCard}>
            <View style={styles.kpiHeaderRow}>
              <View style={[styles.kpiIconBadge, { backgroundColor: "rgba(245, 158, 11, 0.15)" }]}>
                <Store size={18} color="#F59E0B" strokeWidth={2.5} />
              </View>
              <Text style={styles.kpiSubBadge}>{stats.onlineRestaurants} online</Text>
            </View>
            <Text style={styles.kpiValue}>{stats.totalRestaurants}</Text>
            <Text style={styles.kpiLabel}>Nhà hàng đối tác</Text>
          </View>

          {/* Card 3: Drivers */}
          <View style={styles.kpiCard}>
            <View style={styles.kpiHeaderRow}>
              <View style={[styles.kpiIconBadge, { backgroundColor: "rgba(59, 130, 246, 0.15)" }]}>
                <Bike size={18} color="#3B82F6" strokeWidth={2.5} />
              </View>
              <Text style={styles.kpiSubBadge}>{stats.availableDrivers} rảnh</Text>
            </View>
            <Text style={styles.kpiValue}>{stats.activeDrivers}</Text>
            <Text style={styles.kpiLabel}>Tài xế trực tuyến</Text>
          </View>

          {/* Card 4: Customers */}
          <View style={styles.kpiCard}>
            <View style={styles.kpiHeaderRow}>
              <View style={[styles.kpiIconBadge, { backgroundColor: "rgba(236, 72, 153, 0.15)" }]}>
                <Users size={18} color="#EC4899" strokeWidth={2.5} />
              </View>
              <Text style={styles.kpiGrowthPositive}>{stats.newCustomersToday}</Text>
            </View>
            <Text style={styles.kpiValue}>14.8k</Text>
            <Text style={styles.kpiLabel}>Khách hàng đăng ký</Text>
          </View>
        </View>

        {/* Financial Analytics Card */}
        <View style={styles.financeCard}>
          <View style={styles.financeHeaderRow}>
            <View>
              <Text style={styles.financeTag}>TÀI CHÍNH TOÀN NỀN TẢNG</Text>
              <Text style={styles.financeTitle}>Doanh số sàn (GMV)</Text>
            </View>
            <View style={styles.financeBadge}>
              <TrendingUp size={16} color="#84CC16" />
              <Text style={styles.financeBadgeText}>+18.4% Tháng này</Text>
            </View>
          </View>

          <Text style={styles.grossNumber}>{formatVND(stats.grossRevenue)}</Text>

          <View style={styles.financeSubRow}>
            <View style={styles.financeSubItem}>
              <Text style={styles.subItemLabel}>HOA HỒNG SÀN THỰC THU (15%)</Text>
              <Text style={styles.subItemValue}>{formatVND(stats.netCommission)}</Text>
            </View>
            <View style={styles.financeDivider} />
            <View style={styles.financeSubItem}>
              <Text style={styles.subItemLabel}>GIÁ TRỊ ĐƠN TB (AOV)</Text>
              <Text style={styles.subItemValue}>{formatVND(stats.avgTicket)}</Text>
            </View>
          </View>
        </View>

        {/* Top Performing Restaurants */}
        <View style={styles.sectionContainer}>
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionTitle}>TOP NHÀ HÀNG DOANH SỐ</Text>
            <TouchableOpacity onPress={() => Alert.alert("Nhà hàng", "Xem toàn bộ 86 nhà hàng đối tác")}>
              <Text style={styles.viewAllText}>Xem tất cả</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.restaurantListCard}>
            {topRestaurants.map((r, idx) => (
              <View key={r.id} style={styles.restaurantRow}>
                <View style={styles.rankCircle}>
                  <Text style={styles.rankText}>#{idx + 1}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.restRowName}>{r.name}</Text>
                  <Text style={styles.restRowSub}>
                    {r.orders} đơn • Đánh giá {r.rating}★
                  </Text>
                </View>
                <Text style={styles.restRowRevenue}>{formatVND(r.revenue)}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Recent System Activity Log */}
        <View style={styles.sectionContainer}>
          <Text style={styles.sectionTitle}>NHẬT KÝ HỆ THỐNG GẦN ĐÂY</Text>
          <View style={styles.activityListCard}>
            {recentActivities.map((act) => (
              <View key={act.id} style={styles.activityRow}>
                <View style={styles.activityBullet} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.activityTitle}>{act.title}</Text>
                  <Text style={styles.activityDesc}>{act.desc}</Text>
                </View>
                <Text style={styles.activityTime}>{act.time}</Text>
              </View>
            ))}
          </View>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0B0C0E",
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
  adminTagRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 4,
  },
  adminTagText: {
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
  headerBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    alignItems: "center",
    justifyContent: "center",
  },
  logoutBtn: {
    backgroundColor: "rgba(251, 65, 65, 0.12)",
  },
  scrollContent: {
    padding: 18,
    paddingBottom: 40,
    gap: 20,
  },
  bannerBox: {
    backgroundColor: "rgba(255, 255, 255, 0.04)",
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.07)",
  },
  bannerGreeting: {
    fontSize: 15,
    fontWeight: "900",
    color: "#FFFFFF",
  },
  bannerSubtitle: {
    fontSize: 12,
    color: "#9CA3AF",
    marginTop: 4,
    lineHeight: 18,
  },
  kpiGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
  },
  kpiCard: {
    width: (width - 48) / 2,
    backgroundColor: "#14161A",
    borderRadius: 22,
    padding: 16,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.07)",
  },
  kpiHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  kpiIconBadge: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  kpiGrowthPositive: {
    fontSize: 11,
    fontWeight: "900",
    color: "#84CC16",
  },
  kpiSubBadge: {
    fontSize: 10,
    fontWeight: "800",
    color: "#9CA3AF",
  },
  kpiValue: {
    fontSize: 26,
    fontWeight: "900",
    color: "#FFFFFF",
    letterSpacing: -0.5,
  },
  kpiLabel: {
    fontSize: 11,
    fontWeight: "700",
    color: "#6B7280",
    marginTop: 4,
  },
  financeCard: {
    backgroundColor: "#181A20",
    borderRadius: 26,
    padding: 22,
    borderWidth: 1,
    borderColor: "rgba(132, 204, 22, 0.25)",
  },
  financeHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  financeTag: {
    fontSize: 10,
    fontWeight: "900",
    color: "#84CC16",
    letterSpacing: 1.5,
  },
  financeTitle: {
    fontSize: 16,
    fontWeight: "900",
    color: "#FFFFFF",
    marginTop: 2,
  },
  financeBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(132, 204, 22, 0.15)",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
    gap: 4,
  },
  financeBadgeText: {
    fontSize: 10,
    fontWeight: "900",
    color: "#84CC16",
  },
  grossNumber: {
    fontSize: 32,
    fontWeight: "900",
    color: "#FFFFFF",
    marginTop: 14,
    marginBottom: 18,
    letterSpacing: -0.5,
  },
  financeSubRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: "rgba(255, 255, 255, 0.08)",
  },
  financeSubItem: {
    flex: 1,
  },
  subItemLabel: {
    fontSize: 9,
    fontWeight: "800",
    color: "#6B7280",
    letterSpacing: 1,
  },
  subItemValue: {
    fontSize: 15,
    fontWeight: "900",
    color: "#D1D5DB",
    marginTop: 4,
  },
  financeDivider: {
    width: 1,
    height: 30,
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    marginHorizontal: 14,
  },
  sectionContainer: {
    gap: 12,
  },
  sectionHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: "900",
    color: "#9CA3AF",
    letterSpacing: 1.5,
  },
  viewAllText: {
    fontSize: 11,
    fontWeight: "800",
    color: "#84CC16",
  },
  restaurantListCard: {
    backgroundColor: "#14161A",
    borderRadius: 24,
    padding: 16,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.07)",
    gap: 14,
  },
  restaurantRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  rankCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    alignItems: "center",
    justifyContent: "center",
  },
  rankText: {
    fontSize: 11,
    fontWeight: "900",
    color: "#84CC16",
  },
  restRowName: {
    fontSize: 14,
    fontWeight: "800",
    color: "#FFFFFF",
  },
  restRowSub: {
    fontSize: 11,
    color: "#6B7280",
    marginTop: 2,
  },
  restRowRevenue: {
    fontSize: 14,
    fontWeight: "900",
    color: "#D1D5DB",
  },
  activityListCard: {
    backgroundColor: "#14161A",
    borderRadius: 24,
    padding: 18,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.07)",
    gap: 16,
  },
  activityRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
  },
  activityBullet: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#84CC16",
    marginTop: 5,
  },
  activityTitle: {
    fontSize: 13,
    fontWeight: "800",
    color: "#FFFFFF",
  },
  activityDesc: {
    fontSize: 11,
    color: "#9CA3AF",
    marginTop: 2,
    lineHeight: 16,
  },
  activityTime: {
    fontSize: 10,
    fontWeight: "700",
    color: "#6B7280",
  },
});
