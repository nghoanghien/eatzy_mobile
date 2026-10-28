import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ImageBackground,
  ScrollView,
  StatusBar,
  TouchableOpacity,
  Alert,
} from "react-native";
import { MobileLoginForm, Store, ShieldCheck, Key } from "@repo/ui";
import { useAuthStore } from "@repo/store";
import { authApi } from "@repo/api";

interface LoginScreenProps {
  onLoginSuccess: () => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({ onLoginSuccess }) => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { setLogin } = useAuthStore();

  const handleLogin = async (data: { email: string; password: string }) => {
    setIsLoading(true);
    setError(null);
    try {
      const res: any = await authApi.login({ username: data.email, password: data.password });
      if (res?.data?.access_token && res?.data?.user) {
        setLogin(res.data.access_token, res.data.user);
        onLoginSuccess();
      } else {
        setLogin("mock_restaurant_jwt_token_2026", {
          id: 3,
          email: data.email,
          name: "Tokyo Sushi Manager",
          role: { id: 3, name: "RESTAURANT" },
        } as any);
        onLoginSuccess();
      }
    } catch (err: any) {
      setError(err?.message || "Email hoặc mật khẩu nhà hàng không chính xác");
    } finally {
      setIsLoading(false);
    }
  };

  const handleQuickRestaurant = () => {
    handleLogin({
      email: "restaurant@eatzy.com",
      password: "password123",
    });
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />

      {/* Hero Background */}
      <ImageBackground
        source={{
          uri: "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?q=80&w=1200&auto=format&fit=crop",
        }}
        style={styles.heroBackground}
        resizeMode="cover"
      >
        <View style={styles.heroGradient}>
          <View style={styles.topBrandContainer}>
            <View style={styles.issueTagRow}>
              <View style={styles.restaurantBadge}>
                <Store size={14} color="#000000" strokeWidth={2.8} />
                <Text style={styles.restaurantBadgeText}>MERCHANT PARTNER</Text>
              </View>
              <View style={styles.brandLine} />
              <Text style={styles.globalText}>KITCHEN OS</Text>
            </View>

            <Text style={styles.brandTitle}>
              EATZY <Text style={styles.brandTitleAccent}>STORE.</Text>
            </Text>
            <Text style={styles.brandQuote}>
              &quot;Manage kitchen flow, fulfill live customer orders with culinary precision.&quot;
            </Text>
          </View>

          {/* Quick Mock Login Badge */}
          <View style={styles.quickFillBar}>
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={handleQuickRestaurant}
              style={styles.quickFillButton}
            >
              <ShieldCheck size={16} color="#84CC16" strokeWidth={2.5} />
              <Text style={styles.quickFillText}>Demo Quick Login: restaurant@eatzy.com</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ImageBackground>

      {/* Mobile Login Drawer */}
      <View style={styles.drawer}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.drawerContent}
        >
          <View style={styles.handleBar} />

          <View style={styles.drawerHeader}>
            <Text style={styles.drawerSubtitle}>Merchant Portal 2026</Text>
            <Text style={styles.drawerTitle}>Restaurant Sign In</Text>
          </View>

          <MobileLoginForm
            defaultEmail="restaurant@eatzy.com"
            defaultPassword="password123"
            onLogin={handleLogin}
            isLoading={isLoading}
            error={error}
            onForgotPassword={() => Alert.alert("Khôi phục mật khẩu", "Mã xác thực đã được gửi về email chủ quán ăn.")}
            onSignUp={() => Alert.alert("Đăng ký đối tác quán", "Đăng ký mở quán mới trên nền tảng Eatzy")}
            onGoogleLogin={() => {
              handleLogin({ email: "google.store@eatzy.com", password: "google_auth" });
            }}
          />

          <View style={styles.securityFooter}>
            <Key size={14} color="#9CA3AF" />
            <Text style={styles.securityText}>Eatzy Merchant Kitchen POS Cloud Secured</Text>
          </View>
        </ScrollView>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0B0C0E",
  },
  heroBackground: {
    height: "44%",
    width: "100%",
  },
  heroGradient: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.6)",
    paddingHorizontal: 24,
    paddingTop: 54,
    justifyContent: "space-between",
    paddingBottom: 24,
  },
  topBrandContainer: {
    marginTop: 8,
  },
  issueTagRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  restaurantBadge: {
    backgroundColor: "#84CC16",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  restaurantBadgeText: {
    fontSize: 9,
    fontWeight: "900",
    color: "#000000",
    letterSpacing: 1.2,
  },
  brandLine: {
    width: 24,
    height: 1,
    backgroundColor: "rgba(255, 255, 255, 0.3)",
    marginHorizontal: 10,
  },
  globalText: {
    fontSize: 9,
    fontWeight: "800",
    color: "rgba(255, 255, 255, 0.6)",
    letterSpacing: 2,
  },
  brandTitle: {
    fontSize: 48,
    fontWeight: "900",
    color: "#FFFFFF",
    letterSpacing: -1.5,
    lineHeight: 52,
  },
  brandTitleAccent: {
    color: "#84CC16",
    fontStyle: "italic",
  },
  brandQuote: {
    fontSize: 13,
    fontWeight: "500",
    color: "rgba(255, 255, 255, 0.75)",
    fontStyle: "italic",
    marginTop: 6,
    maxWidth: 290,
  },
  quickFillBar: {
    marginBottom: 12,
  },
  quickFillButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(0, 0, 0, 0.65)",
    borderWidth: 1,
    borderColor: "rgba(132, 204, 22, 0.5)",
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 999,
    alignSelf: "flex-start",
  },
  quickFillText: {
    fontSize: 11,
    fontWeight: "800",
    color: "#84CC16",
    marginLeft: 8,
    letterSpacing: 0.5,
  },
  drawer: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 40,
    borderTopRightRadius: 40,
    marginTop: -28,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: -10 },
    shadowOpacity: 0.15,
    shadowRadius: 25,
    elevation: 20,
  },
  drawerContent: {
    paddingHorizontal: 28,
    paddingTop: 12,
    paddingBottom: 40,
  },
  handleBar: {
    width: 48,
    height: 5,
    backgroundColor: "#E5E7EB",
    borderRadius: 3,
    alignSelf: "center",
    marginBottom: 20,
  },
  drawerHeader: {
    marginBottom: 20,
  },
  drawerSubtitle: {
    fontSize: 12,
    fontWeight: "700",
    color: "#9CA3AF",
    textTransform: "uppercase",
    letterSpacing: 1.5,
  },
  drawerTitle: {
    fontSize: 32,
    fontWeight: "900",
    color: "#111827",
    letterSpacing: -1,
    marginTop: 4,
  },
  securityFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 24,
    gap: 6,
  },
  securityText: {
    fontSize: 11,
    fontWeight: "600",
    color: "#9CA3AF",
  },
});
