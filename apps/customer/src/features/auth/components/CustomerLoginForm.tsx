import React, { useState, useMemo, useRef } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Pressable,
  ActivityIndicator,
  ScrollView,
  useWindowDimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  ImageWithFallback,
  ChevronRight,
  Key,
  Eye,
  EyeOff,
  toast,
  cn,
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
  const { width } = useWindowDimensions();
  const isDesktop = width >= 768;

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

  // =========================================================================
  // 1. DESKTOP / TABLET RESPONSIVE VIEW (width >= 768) matching eatzy_frontend
  // =========================================================================
  if (isDesktop) {
    return (
      <View className="flex-1 w-full h-full bg-[#fafafa] flex-row p-3">
        {/* CỘT TRÁI: Editorial Magazine Hero Card */}
        <View className="w-[48%] h-full rounded-2xl overflow-hidden bg-gray-900 border border-gray-100/10 relative">
          <ImageWithFallback
            source={{ uri: HERO_IMAGES[activeTab] }}
            containerClassName="absolute inset-0 w-full h-full"
            className="w-full h-full object-cover opacity-60"
            contentFit="cover"
          />
          <View className="absolute inset-0 bg-black/40" />

          {/* Nội dung Tạp chí Ẩm thực */}
          <View className="relative z-10 w-full p-12 flex-1 justify-between">
            <View>
              <View className="flex-row items-center gap-3 mb-8">
                <View className="px-3.5 py-1.5 bg-lime-500 rounded-full">
                  <Text className="text-black font-anton font-bold text-xs tracking-widest uppercase">
                    Issue No. 01
                  </Text>
                </View>
                <View className="h-px w-20 bg-white/20" />
                <Text className="text-[10px] text-white/40 font-anton uppercase tracking-[0.5em]">
                  Global Presence
                </Text>
              </View>

              <Text className="text-8xl font-anton font-bold text-white tracking-tighter uppercase mb-4 leading-none">
                EAT{"\n"}
                <Text className="text-lime-500 italic">ZY.</Text>
              </Text>
              <Text className="text-white/60 text-lg font-medium max-w-sm leading-relaxed italic">
                &quot;Designing the future of culinary experiences, one plate at a time.&quot;
              </Text>
            </View>

            <View className="flex-row items-center justify-between border-t border-white/10 pt-8">
              <View className="flex-col">
                <Text className="text-[10px] font-anton text-lime-500 uppercase tracking-widest mb-1">
                  Security Verified
                </Text>
                <View className="flex-row items-center gap-2">
                  <Key size={16} color="rgba(255,255,255,0.8)" strokeWidth={2.5} />
                  <Text className="text-sm text-white/80 font-medium tracking-tight">
                    Encrypted Connection
                  </Text>
                </View>
              </View>
              <Text className="text-[10px] text-white/30 font-anton uppercase tracking-[0.4em]">
                Est. 2026
              </Text>
            </View>
          </View>
        </View>

        {/* CỘT PHẢI: Form Đăng Nhập Responsive */}
        <View className="flex-1 h-full bg-[#fafafa] justify-center px-12">
          <View className="max-w-md w-full self-center">
            <View className="mb-6">
              <Text className="text-5xl font-anton font-bold text-black uppercase tracking-tighter leading-none mb-2">
                SIGN IN <Text className="text-gray-300">NOW</Text>
              </Text>
              <Text className="text-gray-400 font-medium italic text-sm">
                Experience the art of dining through our curated network.
              </Text>
            </View>

            <View className="bg-white p-8 rounded-3xl border border-gray-100 shadow-sm">
              {/* API Error Message */}
              {apiError && (
                <View className="mb-4 p-3.5 bg-red-50 border border-red-100 rounded-2xl flex-row items-center gap-2.5">
                  <View className="w-6 h-6 rounded-full bg-red-100 items-center justify-center">
                    <Text className="text-red-500 font-black text-xs">!</Text>
                  </View>
                  <View className="flex-1">
                    <Text className="font-bold text-red-600 text-xs leading-4">
                      {apiError}
                    </Text>
                  </View>
                </View>
              )}

              {/* Email Input */}
              <View className="mb-4">
                <Pressable
                  onPress={() => emailInputRef.current?.focus()}
                  className={cn(
                    "w-full h-14 rounded-2xl flex-row items-center pl-2 pr-4 border-[1.5px]",
                    isEmailFocused
                      ? "bg-white border-gray-900 shadow-sm"
                      : emailError
                        ? "bg-red-50/50 border-red-500"
                        : "bg-gray-100 border-transparent"
                  )}
                >
                  <View className="w-10 h-10 rounded-xl bg-white items-center justify-center mr-3 border border-gray-100 shadow-sm">
                    <Text className="font-extrabold text-sm text-gray-400">@</Text>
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
                    placeholder="name@example.com"
                    placeholderTextColor="#9CA3AF"
                    keyboardType="email-address"
                    autoCapitalize="none"
                    autoCorrect={false}
                    className="flex-1 h-full text-[15px] font-bold text-gray-900"
                  />
                </Pressable>
                {emailError ? (
                  <Text className="text-[10px] text-red-500 font-bold ml-4 mt-1 uppercase tracking-wide">
                    {emailError}
                  </Text>
                ) : null}
              </View>

              {/* Password Input */}
              <View className="mb-4">
                <Pressable
                  onPress={() => passwordInputRef.current?.focus()}
                  className={cn(
                    "w-full h-14 rounded-2xl flex-row items-center pl-2 pr-4 border-[1.5px]",
                    isPasswordFocused
                      ? "bg-white border-gray-900 shadow-sm"
                      : passwordError
                        ? "bg-red-50/50 border-red-500"
                        : "bg-gray-100 border-transparent"
                  )}
                >
                  <View className="w-10 h-10 rounded-xl bg-white items-center justify-center mr-3 border border-gray-100 shadow-sm">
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
                    placeholder="Secure your account"
                    placeholderTextColor="#9CA3AF"
                    secureTextEntry={!showPassword}
                    autoCapitalize="none"
                    className="flex-1 h-full text-[15px] font-bold text-gray-900"
                  />
                  <TouchableOpacity
                    onPress={() => setShowPassword(!showPassword)}
                    activeOpacity={0.7}
                    className="w-9 h-9 items-center justify-center"
                  >
                    {showPassword ? (
                      <EyeOff size={18} color="#9CA3AF" />
                    ) : (
                      <Eye size={18} color="#9CA3AF" />
                    )}
                  </TouchableOpacity>
                </Pressable>
                {passwordError ? (
                  <Text className="text-[10px] text-red-500 font-bold ml-4 mt-1 uppercase tracking-wide">
                    {passwordError}
                  </Text>
                ) : null}

                <View className="flex-row justify-end mt-2">
                  <TouchableOpacity
                    onPress={onForgotClick}
                    activeOpacity={0.7}
                  >
                    <Text className="text-[11px] font-bold text-gray-400 hover:text-black uppercase tracking-widest">
                      Lost your password?
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>

              {/* Submit Button */}
              <TouchableOpacity
                onPress={onFormSubmit}
                disabled={isButtonDisabled}
                activeOpacity={0.88}
                className={cn(
                  "w-full h-14 rounded-2xl items-center justify-center mb-3 transition-all",
                  isButtonDisabled
                    ? "bg-gray-100"
                    : "bg-[#1A1A1A] shadow-md"
                )}
              >
                {isLoading ? (
                  <View className="flex-row items-center gap-2.5">
                    <ActivityIndicator size="small" color="#FFFFFF" />
                    <Text className="text-white font-bold text-sm">Authenticating...</Text>
                  </View>
                ) : (
                  <View className="flex-row items-center gap-2">
                    <Text
                      className={cn(
                        "text-base font-bold tracking-tight",
                        isButtonDisabled ? "text-gray-400" : "text-white"
                      )}
                    >
                      Continue to Eatzy
                    </Text>
                    <ChevronRight
                      size={18}
                      color={isButtonDisabled ? "#9CA3AF" : "#FFFFFF"}
                      strokeWidth={2.5}
                    />
                  </View>
                )}
              </TouchableOpacity>

              {/* Prefill helper */}
              <TouchableOpacity
                onPress={prefillSampleCredentials}
                activeOpacity={0.7}
                className="self-center py-1"
              >
                <Text className="text-[11px] font-bold text-gray-400 underline">
                  Click here for more info.
                </Text>
              </TouchableOpacity>
            </View>

            {/* Footer Decoration */}
            <View className="mt-8 flex-row items-center justify-between">
              <Text className="text-[10px] text-gray-300 font-anton uppercase tracking-widest">
                Customer Interface v4.0
              </Text>
              <Text className="text-[10px] text-gray-300 font-anton uppercase tracking-widest">
                Eatzy Culinary Group © 2026
              </Text>
            </View>
          </View>
        </View>
      </View>
    );
  }

  // =========================================================================
  // 2. MOBILE VIEW (width < 768) matching MobileLoginDrawer in eatzy_frontend
  // =========================================================================
  return (
    <View className="flex-1 bg-black">
      {/* 1. Immersive Full-Screen Hero Image matching eatzy_frontend */}
      <View className="absolute inset-0 w-full h-full" pointerEvents="none">
        <ImageWithFallback
          source={{ uri: HERO_IMAGES[activeTab] }}
          containerClassName="w-full h-full absolute inset-0"
          className="w-full h-full"
          contentFit="cover"
        />
        <View className="absolute inset-0 bg-black/25" />
      </View>

      {/* 2. Scrollable Wrapper with Keyboard Awareness */}
      <KeyboardAwareComponent
        bounces={false}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        bottomOffset={20}
        contentContainerStyle={{ flexGrow: 1, justifyContent: "flex-end" }}
      >
        {/* White Drawer Pinned Flush to Bottom with 48px rounded top corners */}
        <View
          className="w-full bg-white rounded-t-[48px] px-7 pt-8 shadow-2xl"
          style={{ paddingBottom: Math.max(insets.bottom, 24) }}
        >
          {/* Drawer Header: Slogan on left, Sign up button on right */}
          <View className="flex-row items-center justify-between mb-5">
            <Text className="text-gray-400 font-bold text-xs tracking-tight opacity-70">
              Eat Eatzy, eat easy!
            </Text>
            <TouchableOpacity
              onPress={onSignUpClick}
              activeOpacity={0.7}
              className="flex-row items-center gap-0.5"
            >
              <Text className="text-gray-900 font-black text-base tracking-tighter">
                Sign up
              </Text>
              <ChevronRight size={18} color="#111827" strokeWidth={2.7} />
            </TouchableOpacity>
          </View>

          {/* Drawer Title: 5xl font-black matching MobileLoginDrawer */}
          <View className="mb-4">
            <Text className="text-5xl font-black text-gray-900 tracking-tighter">
              Log in
            </Text>
          </View>

          {/* API Error Message Display matching eatzy_frontend */}
          {apiError && (
            <View className="mb-4 p-3.5 bg-red-50 border border-red-100 rounded-2xl flex-row items-center gap-2.5">
              <View className="w-6 h-6 rounded-full bg-red-100 items-center justify-center">
                <Text className="text-red-500 font-black text-xs">!</Text>
              </View>
              <View className="flex-1">
                <Text className="font-bold text-red-600 text-xs leading-4">
                  {apiError}
                </Text>
              </View>
            </View>
          )}

          {/* FORM SECTION */}
          <View className="gap-1">
            {/* EMAIL CAPSULE INPUT */}
            <View className="mb-2.5">
              <Pressable
                onPress={() => emailInputRef.current?.focus()}
                className={cn(
                  "w-full h-[60px] rounded-full flex-row items-center pl-1.5 pr-4 border-[1.5px]",
                  isEmailFocused
                    ? "bg-white border-gray-900 shadow-md"
                    : emailError
                      ? "bg-red-50/50 border-red-500"
                      : "bg-gray-100 border-transparent"
                )}
              >
                <View className="w-11 h-11 rounded-full bg-white items-center justify-center mr-3 border border-gray-100 shadow-sm">
                  <Text className="font-extrabold text-sm text-gray-400">@</Text>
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
                  className="flex-1 h-full text-[15px] font-bold text-gray-900"
                />
              </Pressable>
              {/* Instant Realtime Error Message */}
              {emailError ? (
                <Text className="text-[10px] text-red-500 font-bold ml-6 mt-1 uppercase tracking-wide">
                  {emailError}
                </Text>
              ) : null}
            </View>

            {/* PASSWORD CAPSULE INPUT */}
            <View className="mb-2.5">
              <Pressable
                onPress={() => passwordInputRef.current?.focus()}
                className={cn(
                  "w-full h-[60px] rounded-full flex-row items-center pl-1.5 pr-4 border-[1.5px]",
                  isPasswordFocused
                    ? "bg-white border-gray-900 shadow-md"
                    : passwordError
                      ? "bg-red-50/50 border-red-500"
                      : "bg-gray-100 border-transparent"
                )}
              >
                <View className="w-11 h-11 rounded-full bg-white items-center justify-center mr-3 border border-gray-100 shadow-sm">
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
                  className="flex-1 h-full text-[15px] font-bold text-gray-900"
                />
                <TouchableOpacity
                  onPress={() => setShowPassword(!showPassword)}
                  activeOpacity={0.7}
                  className="w-9 h-9 items-center justify-center"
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
                <Text className="text-[10px] text-red-500 font-bold ml-6 mt-1 uppercase tracking-wide">
                  {passwordError}
                </Text>
              ) : null}

              {/* Forgot password button matching eatzy_frontend */}
              <View className="flex-row justify-end px-2 mt-2">
                <TouchableOpacity
                  onPress={onForgotClick}
                  activeOpacity={0.7}
                  className="flex-row items-center gap-1"
                >
                  <Text className="text-[11px] font-bold text-gray-400 uppercase tracking-widest">
                    FORGOT PASSWORD
                  </Text>
                  <ChevronRight size={12} color="#9CA3AF" strokeWidth={3} />
                </TouchableOpacity>
              </View>
            </View>

            {/* Privacy note matching eatzy_frontend */}
            <View className="pt-2">
              <Text className="text-[11px] text-gray-400 font-medium leading-4 mb-4 px-1.5">
                Eatzy ensures your privacy and personal data remains protected by advanced encryption systems.
              </Text>

              {/* Submit CTA Button matching MobileLoginDrawer */}
              <TouchableOpacity
                onPress={onFormSubmit}
                disabled={isButtonDisabled}
                activeOpacity={0.88}
                className={cn(
                  "w-full h-[60px] rounded-full items-center justify-center mb-3 transition-all",
                  isButtonDisabled
                    ? "bg-gray-100"
                    : "bg-black shadow-lg"
                )}
              >
                {isLoading ? (
                  <View className="flex-row items-center gap-2.5">
                    <ActivityIndicator size="small" color="#FFFFFF" />
                    <Text className="text-white font-bold text-sm">Authenticating...</Text>
                  </View>
                ) : (
                  <View className="flex-row items-center gap-2">
                    <Text
                      className={cn(
                        "text-[17px] font-black tracking-tight",
                        isButtonDisabled ? "text-gray-300" : "text-white"
                      )}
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
                className="self-center py-1"
              >
                <Text className="text-[11px] font-bold text-gray-400 underline">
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
