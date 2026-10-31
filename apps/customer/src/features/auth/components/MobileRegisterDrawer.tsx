import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  Pressable,
  TouchableOpacity,
  ActivityIndicator,
  BackHandler,
} from "react-native";
import { router } from "expo-router";
import Animated, { FadeIn } from "react-native-reanimated";
import {
  ChevronRight,
  ArrowLeft,
  Key,
  User,
  Phone,
  CheckCircle2,
  Eye,
  EyeOff,
  toast,
  cn,
} from "@repo/ui";
import { AuthInputCapsule } from "./AuthInputCapsule";
import { OTPInput } from "./OTPInput";
import { DEMO_CREDENTIALS } from "../constants/authConstants";
import { useAuthDrawer } from "../context/AuthDrawerContext";

export interface MobileRegisterDrawerProps {
  onBackToLogin?: () => void;
}

type RegisterStep = "email" | "otp" | "info" | "success";

export const MobileRegisterDrawer: React.FC<MobileRegisterDrawerProps> = ({
  onBackToLogin,
}) => {
  const { animateExit } = useAuthDrawer();
  const [currentStep, setCurrentStep] = useState<RegisterStep>("email");
  const [isLoading, setIsLoading] = useState(false);

  // Form states
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [fullName, setFullName] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [phone, setPhone] = useState("");

  // Error states
  const [emailError, setEmailError] = useState<string | null>(null);
  const [otpError, setOtpError] = useState<string | null>(null);
  const [nameError, setNameError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [phoneError, setPhoneError] = useState<string | null>(null);

  // Animate exit slide-down before transitioning back to login
  const handleBackToLogin = useCallback(() => {
    animateExit(() => {
      if (onBackToLogin) {
        onBackToLogin();
      } else {
        router.replace("/(public)/login");
      }
    });
  }, [animateExit, onBackToLogin]);

  // Intercept Android hardware back button
  useEffect(() => {
    const backHandler = BackHandler.addEventListener(
      "hardwareBackPress",
      () => {
        if (currentStep === "otp") {
          setCurrentStep("email");
          return true;
        }
        if (currentStep === "info") {
          setCurrentStep("otp");
          return true;
        }
        handleBackToLogin();
        return true;
      }
    );
    return () => backHandler.remove();
  }, [currentStep, handleBackToLogin]);

  // Step 1: Validate Email & Send Code
  const handleEmailContinue = async () => {
    if (!email.trim()) {
      setEmailError("VUI LÒNG NHẬP EMAIL");
      return;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      setEmailError("EMAIL KHÔNG ĐÚNG ĐỊNH DẠNG");
      return;
    }

    setEmailError(null);
    setIsLoading(true);
    await new Promise((res) => setTimeout(res, 600));
    setIsLoading(false);
    toast.info(`Mã xác thực 6 số đã được gửi đến: ${email.trim()}`, {
      description: "Gợi ý mã thử nghiệm: 123456",
    });
    setCurrentStep("otp");
  };

  // Step 2: Verify OTP
  const handleVerifyOtp = async () => {
    if (otp.length < 6) {
      setOtpError("VUI LÒNG NHẬP ĐỦ 6 SỐ OTP");
      return;
    }

    setIsLoading(true);
    setOtpError(null);
    await new Promise((res) => setTimeout(res, 500));
    setIsLoading(false);

    if (otp === DEMO_CREDENTIALS.demoOtp || otp === "123456") {
      setCurrentStep("info");
    } else {
      setOtpError("MÃ XÁC THỰC KHÔNG ĐÚNG (THỬ: 123456)");
    }
  };

  // Step 3: Complete registration
  const handleCompleteRegistration = async () => {
    let hasError = false;
    if (!fullName.trim() || fullName.trim().length < 2) {
      setNameError("HỌ VÀ TÊN TỐI THIỂU 2 KÝ TỰ");
      hasError = true;
    } else {
      setNameError(null);
    }

    if (!password || password.length < 6) {
      setPasswordError("MẬT KHẨU TỐI THIỂU 6 KÝ TỰ");
      hasError = true;
    } else {
      setPasswordError(null);
    }

    const phoneRegex = /^(0|\+84)[3|5|7|8|9][0-9]{8}$/;
    if (!phone.trim() || !phoneRegex.test(phone.trim())) {
      setPhoneError("SỐ ĐIỆN THOẠI KHÔNG HỢP LỆ");
      hasError = true;
    } else {
      setPhoneError(null);
    }

    if (hasError) return;

    setIsLoading(true);
    await new Promise((res) => setTimeout(res, 800));
    setIsLoading(false);
    toast.success("Tạo tài khoản thành công!");
    setCurrentStep("success");
  };

  // =========================================================================
  // STEP 4: SUCCESS VIEW
  // =========================================================================
  if (currentStep === "success") {
    return (
      <Animated.View entering={FadeIn.duration(200)} className="items-center py-6">
        <View className="w-20 h-20 rounded-full bg-lime-100 items-center justify-center mb-6">
          <CheckCircle2 size={48} color="#78C841" strokeWidth={2.5} />
        </View>

        <Text className="text-4xl font-black text-gray-900 tracking-tighter text-center mb-2">
          Welcome to Eatzy!
        </Text>
        <Text className="text-gray-500 font-medium text-sm text-center leading-relaxed max-w-xs mb-8">
          Tài khoản của bạn đã sẵn sàng. Hãy bắt đầu khám phá thế giới ẩm thực độc quyền ngay bây giờ.
        </Text>

        <TouchableOpacity
          activeOpacity={0.85}
          onPress={handleBackToLogin}
          className="w-full h-[60px] rounded-full bg-black items-center justify-center shadow-lg"
        >
          <Text className="text-white text-base font-black tracking-tight">
            Sign In to Your Account
          </Text>
        </TouchableOpacity>
      </Animated.View>
    );
  }

  // =========================================================================
  // STEPS 1 - 3
  // =========================================================================
  return (
    <View>
      {/* Drawer Header */}
      <View className="flex-row items-center justify-between mb-4">
        {currentStep === "email" ? (
          <Text className="text-gray-400 font-bold text-xs tracking-tight opacity-70">
            Eat Eatzy, eat easy!
          </Text>
        ) : (
          <TouchableOpacity
            focusable={false}
            activeOpacity={0.6}
            onPressIn={() => {
              if (currentStep === "otp") setCurrentStep("email");
              if (currentStep === "info") setCurrentStep("otp");
            }}
            onPress={() => {
              if (currentStep === "otp") setCurrentStep("email");
              if (currentStep === "info") setCurrentStep("otp");
            }}
            hitSlop={{ top: 16, bottom: 16, left: 16, right: 16 }}
            pressRetentionOffset={{ top: 40, bottom: 40, left: 40, right: 40 }}
            className="flex-row items-center gap-1.5 min-h-[44px] px-1 justify-center"
          >
            <ArrowLeft size={18} color="#111827" strokeWidth={2.5} />
            <Text className="text-gray-900 font-bold text-xs">Quay lại</Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity
          focusable={false}
          activeOpacity={0.6}
          onPressIn={handleBackToLogin}
          onPress={handleBackToLogin}
          hitSlop={{ top: 16, bottom: 16, left: 16, right: 16 }}
          pressRetentionOffset={{ top: 40, bottom: 40, left: 40, right: 40 }}
          className="flex-row items-center gap-0.5 min-h-[44px] px-1 justify-center"
        >
          <Text className="text-gray-900 font-black text-base tracking-tighter">
            Sign in
          </Text>
          <ChevronRight size={18} color="#111827" strokeWidth={2.7} />
        </TouchableOpacity>
      </View>

      {/* Drawer Title & Subtitle */}
      <View className="mb-6">
        <Text className="text-5xl font-black text-gray-900 tracking-tighter mb-1.5">
          {currentStep === "email"
            ? "Join Eatzy"
            : currentStep === "otp"
              ? "Verification"
              : "Profile Info"}
        </Text>
        <Text className="text-gray-400 font-medium text-sm italic">
          {currentStep === "email"
            ? "Create your culinary passport with exclusive access."
            : currentStep === "otp"
              ? `Code sent to ${email || "your email"}`
              : "Set up your security credentials."}
        </Text>
      </View>

      {/* STEP 1: EMAIL */}
      {currentStep === "email" && (
        <Animated.View entering={FadeIn.duration(200)} className="gap-2">
          <AuthInputCapsule
            icon={<Text className="font-extrabold text-sm text-gray-400">@</Text>}
            value={email}
            onChangeText={(text) => {
              setEmail(text);
              if (emailError) setEmailError(null);
            }}
            placeholder="e-mail address"
            keyboardType="email-address"
            autoCapitalize="none"
            error={emailError}
            returnKeyType="done"
            onSubmitEditing={handleEmailContinue}
          />

          <Pressable
            onPress={handleEmailContinue}
            disabled={isLoading || !email.trim()}
            style={({ pressed }) => [
              {
                opacity: pressed && email.trim() ? 0.85 : 1,
                transform: [{ scale: pressed && email.trim() ? 0.97 : 1 }],
              },
            ]}
            className={cn(
              "w-full h-[60px] rounded-full items-center justify-center mt-4",
              isLoading || !email.trim() ? "bg-gray-100" : "bg-black"
            )}
          >
            {isLoading ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <View className="flex-row items-center gap-2">
                <Text
                  className={cn(
                    "text-[17px] font-black tracking-tight",
                    !email.trim() ? "text-gray-300" : "text-white"
                  )}
                >
                  Continue
                </Text>
                <ChevronRight
                  size={20}
                  color={!email.trim() ? "#D1D5DB" : "#FFFFFF"}
                  strokeWidth={3}
                />
              </View>
            )}
          </Pressable>
        </Animated.View>
      )}

      {/* STEP 2: OTP */}
      {currentStep === "otp" && (
        <Animated.View entering={FadeIn.duration(200)} className="gap-3">
          <OTPInput
            value={otp}
            onChange={(val) => {
              setOtp(val);
              if (otpError) setOtpError(null);
            }}
            error={otpError}
          />

          <View className="flex-row items-center justify-center my-2">
            <Text className="text-[11px] text-gray-400 font-medium">
              Gợi ý mã thử nghiệm:{" "}
            </Text>
            <Pressable
              onPress={() => setOtp("123456")}
              hitSlop={8}
              style={({ pressed }) => [{ opacity: pressed ? 0.5 : 1 }]}
            >
              <Text className="text-[11px] font-bold text-black underline">
                123456
              </Text>
            </Pressable>
          </View>

          <Pressable
            onPress={handleVerifyOtp}
            disabled={isLoading || otp.length < 6}
            style={({ pressed }) => [
              {
                opacity: pressed && otp.length >= 6 ? 0.85 : 1,
                transform: [{ scale: pressed && otp.length >= 6 ? 0.97 : 1 }],
              },
            ]}
            className={cn(
              "w-full h-[60px] rounded-full items-center justify-center mt-2",
              isLoading || otp.length < 6 ? "bg-gray-100" : "bg-black"
            )}
          >
            {isLoading ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Text
                className={cn(
                  "text-[17px] font-black tracking-tight",
                  otp.length < 6 ? "text-gray-300" : "text-white"
                )}
              >
                Verify Code
              </Text>
            )}
          </Pressable>
        </Animated.View>
      )}

      {/* STEP 3: PROFILE INFO */}
      {currentStep === "info" && (
        <Animated.View entering={FadeIn.duration(200)} className="gap-1">
          <AuthInputCapsule
            icon={<User size={16} color="#9CA3AF" strokeWidth={3.0} />}
            value={fullName}
            onChangeText={(text) => {
              setFullName(text);
              if (nameError) setNameError(null);
            }}
            placeholder="Full Name"
            autoCapitalize="words"
            error={nameError}
          />

          <AuthInputCapsule
            icon={<Key size={16} color="#9CA3AF" strokeWidth={3.0} />}
            value={password}
            onChangeText={(text) => {
              setPassword(text);
              if (passwordError) setPasswordError(null);
            }}
            placeholder="Choose Password (min 6 chars)"
            secureTextEntry={!showPassword}
            autoCapitalize="none"
            error={passwordError}
            rightElement={
              <Pressable
                onPress={() => setShowPassword(!showPassword)}
                hitSlop={10}
                style={({ pressed }) => [{ opacity: pressed ? 0.5 : 1 }]}
                className="w-9 h-9 items-center justify-center"
              >
                {showPassword ? (
                  <EyeOff size={18} color="#9CA3AF" />
                ) : (
                  <Eye size={18} color="#9CA3AF" />
                )}
              </Pressable>
            }
          />

          <AuthInputCapsule
            icon={<Phone size={16} color="#9CA3AF" strokeWidth={3.0} />}
            value={phone}
            onChangeText={(text) => {
              setPhone(text);
              if (phoneError) setPhoneError(null);
            }}
            placeholder="Phone Number (e.g. 0901234567)"
            keyboardType="phone-pad"
            error={phoneError}
          />

          <Pressable
            onPress={handleCompleteRegistration}
            disabled={isLoading}
            style={({ pressed }) => [
              {
                opacity: pressed ? 0.85 : 1,
                transform: [{ scale: pressed ? 0.97 : 1 }],
              },
            ]}
            className="w-full h-[60px] rounded-full bg-black items-center justify-center mt-4"
          >
            {isLoading ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Text className="text-white text-[17px] font-black tracking-tight">
                Complete Registration
              </Text>
            )}
          </Pressable>
        </Animated.View>
      )}
    </View>
  );
};

export default MobileRegisterDrawer;
