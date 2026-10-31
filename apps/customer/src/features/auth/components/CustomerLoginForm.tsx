import React, { useState, useMemo, useRef } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Pressable,
  ActivityIndicator,
  StyleSheet,
  ScrollView,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  ImageWithFallback,
  ChevronRight,
  Key,
  Eye,
  EyeOff,
  toast,
} from "@repo/ui";
import { useCustomerAuth } from "../hooks/useCustomerAuth";

let KeyboardAwareComponent: any = ScrollView;
try {
  const { KeyboardAwareScrollView } = require("react-native-keyboard-controller");
  if (KeyboardAwareScrollView) {
    KeyboardAwareComponent = KeyboardAwareScrollView;
  }
} catch {
  KeyboardAwareComponent = ScrollView;
}

export type AuthTab = "login" | "register" | "forgot";

const HERO_IMAGES: Record<AuthTab, string> = {
  login:
    "https://images.unsplash.com/photo-1504674900247-0877df9cc836?q=80&w=2070&auto=format&fit=crop",
  register:
    "https://images.unsplash.com/photo-1490645935967-10de6ba17061?q=80&w=2053&auto=format&fit=crop",
  forgot:
    "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?q=80&w=2070&auto=format&fit=crop",
};

export const CustomerLoginForm: React.FC = () => {
  const insets = useSafeAreaInsets();
  const { error: apiError, setError: setApiError, isLoading, handleLogin } = useCustomerAuth();

  const [activeTab] = useState<AuthTab>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [isEmailFocused, setIsEmailFocused] = useState(false);
  const [isPasswordFocused, setIsPasswordFocused] = useState(false);

  const [emailTouched, setEmailTouched] = useState(false);
  const [passwordTouched, setPasswordTouched] = useState(false);

  const emailInputRef = useRef<TextInput>(null);
  const passwordInputRef = useRef<TextInput>(null);

  // Realtime instant validation matching eatzy_frontend loginSchema
  const emailError = useMemo(() => {
    if (!emailTouched && !email) return null;
    if (!email.trim()) return "EMAIL LÀ BẮT BUỘC";
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) return "EMAIL KHÔNG HỢP LỆ";
    return null;
  }, [email, emailTouched]);

  const passwordError = useMemo(() => {
    if (!passwordTouched && !password) return null;
    if (!password) return "MẬT KHẨU LÀ BẮT BUỘC";
    if (password.length < 6) return "MẬT KHẨU PHẢI CÓ ÍT NHẤT 6 KÝ TỰ";
    return null;
  }, [password, passwordTouched]);

  const isFormValid =
    email.trim().length > 0 &&
    password.length >= 6 &&
    !emailError &&
    !passwordError;

  const isButtonDisabled = isLoading || !isFormValid;

  const onFormSubmit = async () => {
    if (!isFormValid || isLoading) return;
    await handleLogin(email.trim(), password);
  };

  const onSignUpClick = () => {
    toast.info("Tính năng Đăng ký tài khoản đang được phát triển!", {
      description: "Bạn có thể sử dụng tài khoản customer@eatzy.vn để đăng nhập ngay.",
    });
  };

  const onForgotClick = () => {
    toast.info("Tính năng Khôi phục mật khẩu đang được phát triển!", {
      description: "Vui lòng liên hệ hỗ trợ hoặc sử dụng tài khoản mẫu.",
    });
  };

  const prefillSampleCredentials = () => {
    setEmail("customer@eatzy.vn");
    setPassword("eatzy123");
    setEmailTouched(true);
    setPasswordTouched(true);
    toast.info("Đã điền tài khoản mẫu: customer@eatzy.vn / eatzy123");
  };

  return (
    <View style={styles.container}>
      {/* 1. Immersive Full-Screen Hero Image matching eatzy_frontend */}
      <View style={StyleSheet.absoluteFillObject} pointerEvents="none">
        <ImageWithFallback
          source={{ uri: HERO_IMAGES[activeTab] }}
          containerClassName="w-full h-full absolute inset-0"
          className="w-full h-full"
          contentFit="cover"
        />
        <View style={styles.overlay} />
      </View>

      {/* 2. Scrollable Wrapper with Keyboard Awareness */}
      <KeyboardAwareComponent
        bounces={false}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        bottomOffset={20}
        contentContainerStyle={styles.scrollContainer}
      >
        {/* White Drawer Pinned Flush to Bottom with 48px rounded top corners */}
        <View style={[styles.drawerCard, { paddingBottom: Math.max(insets.bottom, 24) }]}>
          {/* Drawer Header: Slogan on left, Sign up button on right */}
          <View style={styles.headerRow}>
            <Text style={styles.sloganText}>
              Eat Eatzy, eat easy!
            </Text>
            <TouchableOpacity
              onPress={onSignUpClick}
              activeOpacity={0.7}
              style={styles.signUpButton}
            >
              <Text style={styles.signUpText}>
                Sign up
              </Text>
              <ChevronRight size={18} color="#111827" strokeWidth={2.7} />
            </TouchableOpacity>
          </View>

          {/* Drawer Title: 5xl font-black matching MobileLoginDrawer */}
          <View style={styles.titleContainer}>
            <Text style={styles.titleText}>
              Log in
            </Text>
          </View>

          {/* API Error Message Display matching eatzy_frontend */}
          {apiError && (
            <View style={styles.apiErrorBox}>
              <View style={styles.apiErrorIconCircle}>
                <Text style={styles.apiErrorIconText}>!</Text>
              </View>
              <View style={styles.apiErrorTextWrapper}>
                <Text style={styles.apiErrorText}>
                  {apiError}
                </Text>
              </View>
            </View>
          )}

          {/* FORM SECTION */}
          <View style={styles.formSection}>
            {/* EMAIL CAPSULE INPUT */}
            <View style={styles.inputWrapper}>
              <Pressable
                onPress={() => emailInputRef.current?.focus()}
                style={[
                  styles.inputCapsule,
                  isEmailFocused && styles.inputCapsuleFocused,
                  Boolean(emailError) && styles.inputCapsuleError,
                ]}
              >
                <View style={styles.badgeCircle}>
                  <Text style={styles.atBadgeText}>@</Text>
                </View>
                <TextInput
                  ref={emailInputRef}
                  value={email}
                  onChangeText={(text) => {
                    setEmail(text);
                    setEmailTouched(true);
                    if (apiError) setApiError(null);
                  }}
                  onFocus={() => setIsEmailFocused(true)}
                  onBlur={() => {
                    setIsEmailFocused(false);
                    setEmailTouched(true);
                  }}
                  placeholder="e-mail address"
                  placeholderTextColor="#9CA3AF"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  style={styles.textInputField}
                />
              </Pressable>
              {/* Instant Realtime Error Message */}
              {emailError ? (
                <Text style={styles.inlineErrorText}>
                  {emailError}
                </Text>
              ) : null}
            </View>

            {/* PASSWORD CAPSULE INPUT */}
            <View style={styles.inputWrapper}>
              <Pressable
                onPress={() => passwordInputRef.current?.focus()}
                style={[
                  styles.inputCapsule,
                  isPasswordFocused && styles.inputCapsuleFocused,
                  Boolean(passwordError) && styles.inputCapsuleError,
                ]}
              >
                <View style={styles.badgeCircle}>
                  <Key size={16} color="#9CA3AF" strokeWidth={3.0} />
                </View>
                <TextInput
                  ref={passwordInputRef}
                  value={password}
                  onChangeText={(text) => {
                    setPassword(text);
                    setPasswordTouched(true);
                    if (apiError) setApiError(null);
                  }}
                  onFocus={() => setIsPasswordFocused(true)}
                  onBlur={() => {
                    setIsPasswordFocused(false);
                    setPasswordTouched(true);
                  }}
                  placeholder="password"
                  placeholderTextColor="#9CA3AF"
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  style={styles.textInputField}
                />
                <TouchableOpacity
                  onPress={() => setShowPassword(!showPassword)}
                  activeOpacity={0.7}
                  style={styles.eyeToggleButton}
                >
                  {showPassword ? (
                    <EyeOff size={18} color="#9CA3AF" />
                  ) : (
                    <Eye size={18} color="#9CA3AF" />
                  )}
                </TouchableOpacity>
              </Pressable>
              {/* Instant Realtime Error Message */}
              {passwordError ? (
                <Text style={styles.inlineErrorText}>
                  {passwordError}
                </Text>
              ) : null}

              {/* Forgot password button matching eatzy_frontend */}
              <View style={styles.forgotPasswordRow}>
                <TouchableOpacity
                  onPress={onForgotClick}
                  activeOpacity={0.7}
                  style={styles.forgotPasswordButton}
                >
                  <Text style={styles.forgotPasswordText}>
                    FORGOT PASSWORD
                  </Text>
                  <ChevronRight size={12} color="#9CA3AF" strokeWidth={3} />
                </TouchableOpacity>
              </View>
            </View>

            {/* Privacy note matching eatzy_frontend */}
            <View style={styles.bottomBlock}>
              <Text style={styles.privacyText}>
                Eatzy ensures your privacy and personal data remains protected by advanced encryption systems.
              </Text>

              {/* Submit CTA Button matching MobileLoginDrawer */}
              <TouchableOpacity
                onPress={onFormSubmit}
                disabled={isButtonDisabled}
                activeOpacity={0.88}
                style={[
                  styles.ctaButton,
                  isButtonDisabled ? styles.ctaButtonDisabled : styles.ctaButtonEnabled,
                ]}
              >
                {isLoading ? (
                  <View style={styles.loadingWrapper}>
                    <ActivityIndicator size="small" color="#FFFFFF" />
                    <Text style={styles.loadingText}>Authenticating...</Text>
                  </View>
                ) : (
                  <View style={styles.ctaContentRow}>
                    <Text
                      style={[
                        styles.ctaText,
                        isButtonDisabled ? styles.ctaTextDisabled : styles.ctaTextEnabled,
                      ]}
                    >
                      Continue to Explore
                    </Text>
                    <ChevronRight
                      size={20}
                      color={isButtonDisabled ? "#D1D5DB" : "#FFFFFF"}
                      strokeWidth={3}
                    />
                  </View>
                )}
              </TouchableOpacity>

              {/* Click here for more info (prefills sample credentials) */}
              <TouchableOpacity
                onPress={prefillSampleCredentials}
                activeOpacity={0.7}
                style={styles.moreInfoButton}
              >
                <Text style={styles.moreInfoText}>
                  Click here for more info.
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </KeyboardAwareComponent>
    </View>
  );
};

export default CustomerLoginForm;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#000000",
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0, 0, 0, 0.25)",
  },
  scrollContainer: {
    flexGrow: 1,
    justifyContent: "flex-end",
  },
  drawerCard: {
    width: "100%",
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 48,
    borderTopRightRadius: 48,
    paddingHorizontal: 28,
    paddingTop: 32,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: -12 },
    shadowOpacity: 0.15,
    shadowRadius: 24,
    elevation: 25,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 20,
  },
  sloganText: {
    color: "#9CA3AF",
    fontWeight: "700",
    fontSize: 13,
    letterSpacing: -0.2,
    opacity: 0.7,
  },
  signUpButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
  },
  signUpText: {
    color: "#111827",
    fontWeight: "900",
    fontSize: 17,
    letterSpacing: -0.5,
  },
  titleContainer: {
    marginBottom: 16,
  },
  titleText: {
    fontSize: 44,
    fontWeight: "900",
    color: "#111827",
    letterSpacing: -1.5,
  },
  apiErrorBox: {
    marginBottom: 16,
    padding: 14,
    backgroundColor: "#FEF2F2",
    borderWidth: 1,
    borderColor: "#FEE2E2",
    borderRadius: 20,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  apiErrorIconCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: "#FEE2E2",
    alignItems: "center",
    justifyContent: "center",
  },
  apiErrorIconText: {
    color: "#EF4444",
    fontWeight: "900",
    fontSize: 12,
  },
  apiErrorTextWrapper: {
    flex: 1,
  },
  apiErrorText: {
    fontWeight: "700",
    color: "#DC2626",
    fontSize: 13,
    lineHeight: 18,
  },
  formSection: {
    gap: 4,
  },
  inputWrapper: {
    marginBottom: 10,
  },
  inputCapsule: {
    width: "100%",
    height: 60,
    borderRadius: 30,
    flexDirection: "row",
    alignItems: "center",
    paddingLeft: 6,
    paddingRight: 16,
    backgroundColor: "#F3F4F6", // bg-gray-100
    borderWidth: 1.5,
    borderColor: "transparent",
  },
  inputCapsuleFocused: {
    backgroundColor: "#FFFFFF",
    borderColor: "#111827", // Distinct crisp focus border
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 3,
  },
  inputCapsuleError: {
    backgroundColor: "#FEF2F2",
    borderColor: "#EF4444", // Clear red error border
  },
  badgeCircle: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
    borderWidth: 1,
    borderColor: "#F3F4F6",
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  atBadgeText: {
    fontWeight: "800",
    fontSize: 14,
    color: "#9CA3AF",
  },
  textInputField: {
    flex: 1,
    height: "100%",
    fontSize: 15,
    fontWeight: "700",
    color: "#111827",
    fontStyle: "normal",
  },
  eyeToggleButton: {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
  },
  inlineErrorText: {
    fontSize: 10,
    color: "#EF4444",
    fontWeight: "800",
    marginLeft: 20,
    marginTop: 4,
    textTransform: "uppercase",
    letterSpacing: 0.3,
  },
  forgotPasswordRow: {
    flexDirection: "row",
    justifyContent: "flex-end",
    paddingHorizontal: 8,
    marginTop: 8,
  },
  forgotPasswordButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  forgotPasswordText: {
    fontSize: 11,
    fontWeight: "800",
    color: "#9CA3AF",
    letterSpacing: 1,
  },
  bottomBlock: {
    paddingTop: 10,
  },
  privacyText: {
    fontSize: 11,
    color: "#9CA3AF",
    fontWeight: "500",
    lineHeight: 16,
    marginBottom: 16,
    paddingHorizontal: 6,
  },
  ctaButton: {
    width: "100%",
    height: 60,
    borderRadius: 30,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  ctaButtonDisabled: {
    backgroundColor: "#F3F4F6", // gray-100 matching web
  },
  ctaButtonEnabled: {
    backgroundColor: "#000000", // solid black matching web
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 8,
  },
  ctaContentRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  ctaText: {
    fontSize: 17,
    fontWeight: "900",
    letterSpacing: -0.3,
  },
  ctaTextDisabled: {
    color: "#D1D5DB", // muted gray-300 matching web
  },
  ctaTextEnabled: {
    color: "#FFFFFF",
  },
  loadingWrapper: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  loadingText: {
    color: "#FFFFFF",
    fontWeight: "700",
    fontSize: 14,
  },
  moreInfoButton: {
    alignSelf: "center",
    paddingVertical: 4,
  },
  moreInfoText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#9CA3AF",
    textDecorationLine: "underline",
  },
});
