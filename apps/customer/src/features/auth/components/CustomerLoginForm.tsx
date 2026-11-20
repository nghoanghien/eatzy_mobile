import React, { useState, useMemo, useRef } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  TouchableOpacity,
  ActivityIndicator,
} from "react-native";
import { ChevronRight, Key, Eye, EyeOff, cn, AuthInputCapsule } from "@repo/ui";
import { toast } from "@/components/toast";
import { DEMO_CREDENTIALS } from "../constants/authConstants";

export interface CustomerLoginFormProps {
  onSubmit: (email: string, password: string) => Promise<boolean | void>;
  onForgotPassword: () => void;
  isLoading: boolean;
  apiError?: string | null;
  onClearApiError?: () => void;
}

export const CustomerLoginForm: React.FC<CustomerLoginFormProps> = ({
  onSubmit,
  onForgotPassword,
  isLoading,
  apiError,
  onClearApiError,
}) => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [emailTouched, setEmailTouched] = useState(false);
  const [passwordTouched, setPasswordTouched] = useState(false);

  const passwordInputRef = useRef<TextInput>(null);

  // Validation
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

  const handleFormSubmit = async () => {
    if (!isFormValid || isLoading) return;
    await onSubmit(email.trim(), password);
  };

  const prefillSampleCredentials = () => {
    setEmail(DEMO_CREDENTIALS.customer.email);
    setPassword(DEMO_CREDENTIALS.customer.password);
    setEmailTouched(true);
    setPasswordTouched(true);
    onClearApiError?.();
    toast.info("Đã điền tài khoản mẫu: customer@eatzy.vn / eatzy123");
  };

  return (
    <View className="gap-1">
      {/* API Error Message Display */}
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

      {/* Email Capsule Input */}
      <AuthInputCapsule
        icon={<Text className="font-extrabold text-sm text-gray-400">@</Text>}
        value={email}
        onChangeText={(text) => {
          setEmail(text);
          setEmailTouched(true);
          onClearApiError?.();
        }}
        placeholder="e-mail address"
        keyboardType="email-address"
        autoCapitalize="none"
        error={emailError}
        returnKeyType="next"
        onSubmitEditing={() => passwordInputRef.current?.focus()}
      />

      {/* Password Capsule Input */}
      <AuthInputCapsule
        inputRef={passwordInputRef}
        icon={<Key size={16} color="#9CA3AF" strokeWidth={3.0} />}
        value={password}
        onChangeText={(text) => {
          setPassword(text);
          setPasswordTouched(true);
          onClearApiError?.();
        }}
        placeholder="password"
        secureTextEntry={!showPassword}
        autoCapitalize="none"
        error={passwordError}
        returnKeyType="done"
        onSubmitEditing={handleFormSubmit}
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

      {/* Forgot Password Link with active touch feedback */}
      <View className="flex-row justify-end px-1 mt-0.5 mb-1">
        <TouchableOpacity
          focusable={false}
          activeOpacity={0.6}
          onPressIn={onForgotPassword}
          onPress={onForgotPassword}
          hitSlop={{ top: 16, bottom: 16, left: 16, right: 16 }}
          pressRetentionOffset={{ top: 40, bottom: 40, left: 40, right: 40 }}
          className="flex-row items-center gap-1 min-h-[44px] px-2 justify-center"
        >
          <Text className="text-[11px] font-bold text-gray-400 uppercase tracking-widest">
            FORGOT PASSWORD
          </Text>
          <ChevronRight size={12} color="#9CA3AF" strokeWidth={3} />
        </TouchableOpacity>
      </View>

      {/* Privacy Note */}
      <View className="pt-1">
        <Text className="text-[11px] text-gray-400 font-medium leading-4 mb-3 px-1.5">
          Eatzy ensures your privacy and personal data remains protected by advanced encryption systems.
        </Text>

        {/* Submit CTA Button with active scale animation */}
        <Pressable
          focusable={false}
          onPress={handleFormSubmit}
          disabled={isButtonDisabled}
          style={({ pressed }) => [
            {
              opacity: pressed && !isButtonDisabled ? 0.85 : 1,
              transform: [{ scale: pressed && !isButtonDisabled ? 0.97 : 1 }],
            },
          ]}
          className={cn(
            "w-full h-[60px] rounded-full items-center justify-center mb-3",
            isButtonDisabled ? "bg-gray-100" : "bg-black"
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
        </Pressable>

        {/* Click here for more info (prefills sample credentials) */}
        <TouchableOpacity
          focusable={false}
          activeOpacity={0.6}
          onPress={prefillSampleCredentials}
          hitSlop={{ top: 16, bottom: 16, left: 16, right: 16 }}
          pressRetentionOffset={{ top: 40, bottom: 40, left: 40, right: 40 }}
          className="self-center min-h-[44px] justify-center px-2 py-1"
        >
          <Text className="text-[11px] font-bold text-gray-400 underline">
            Click here for more info.
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

export default CustomerLoginForm;
