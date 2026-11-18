import React, { useState, useMemo, useRef } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  TouchableOpacity,
  ActivityIndicator,
  Keyboard,
} from "react-native";
import {
  ChevronRight,
  Key,
  Eye,
  EyeOff,
  toast,
  cn,
  AuthInputCapsule,
} from "@repo/ui";
import { restaurantConfig } from "../../../services/restaurant-api";
import { DEMO_CREDENTIALS } from "../constants/authConstants";

export interface RestaurantLoginFormProps {
  onSubmit: (email: string, password: string) => Promise<boolean | void>;
  onForgotPassword: () => void;
  isLoading: boolean;
  apiError?: string | null;
  onClearApiError?: () => void;
}

export const RestaurantLoginForm: React.FC<RestaurantLoginFormProps> = ({
  onSubmit,
  onForgotPassword,
  isLoading,
  apiError,
  onClearApiError,
}) => {
  const demo = __DEV__ && restaurantConfig.isMock;
  const [email, setEmail] = useState(
    demo ? DEMO_CREDENTIALS.restaurant.email : "",
  );
  const [password, setPassword] = useState(
    demo ? DEMO_CREDENTIALS.restaurant.password : "",
  );
  const [showPassword, setShowPassword] = useState(false);

  const [emailTouched, setEmailTouched] = useState(false);
  const [passwordTouched, setPasswordTouched] = useState(false);

  const passwordInputRef = useRef<TextInput>(null);

  // Validation
  const emailError = useMemo(() => {
    if (!emailTouched && !email) return null;
    if (!email.trim()) return "PARTNER E-MAIL IS REQUIRED";
    return null;
  }, [email, emailTouched]);

  const passwordError = useMemo(() => {
    if (!passwordTouched && !password) return null;
    if (!password) return "PASSWORD IS REQUIRED";
    if (password.length < 6) return "PASSWORD MUST BE AT LEAST 6 CHARACTERS";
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
    Keyboard.dismiss();
    await onSubmit(email.trim(), password);
  };

  const prefillSampleCredentials = () => {
    setEmail(DEMO_CREDENTIALS.restaurant.email);
    setPassword(DEMO_CREDENTIALS.restaurant.password);
    setEmailTouched(true);
    setPasswordTouched(true);
    onClearApiError?.();
    toast.info("Đã điền tài khoản mẫu.");
  };

  return (
    <View className="gap-1">
      {/* API Error Message Display - matching eatzy_frontend MobileLoginDrawer */}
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

      {/* Partner Email Capsule Input */}
      <AuthInputCapsule
        icon={<Text className="font-extrabold text-sm text-gray-400">@</Text>}
        value={email}
        onChangeText={(text) => {
          setEmail(text);
          setEmailTouched(true);
          onClearApiError?.();
        }}
        placeholder="partner e-mail address"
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
        placeholder="security password"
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

      {/* Forgot Password Link matching ForgotPasswordDrawer style */}
      <View className="flex-row justify-end px-1 mt-0.5 mb-1">
        <TouchableOpacity
          focusable={false}
          activeOpacity={0.6}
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

      {/* Privacy Note matching MobileLoginDrawer */}
      <View className="pt-6 flex-col">
        <Text className="text-[10px] text-gray-300 font-semibold leading-relaxed max-w-xs ml-2 mb-8">
          Eatzy ensures your partner details and operational data are fully
          protected by advanced encryption systems.
        </Text>

        {/* Submit CTA Button matching ForgotPasswordDrawer & MobileLoginDrawer */}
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
            isButtonDisabled ? "bg-gray-100" : "bg-black",
          )}
        >
          {isLoading ? (
            <View className="flex-row items-center gap-2.5">
              <ActivityIndicator size="small" color="#FFFFFF" />
              <Text className="text-white font-bold text-sm">
                Authenticating...
              </Text>
            </View>
          ) : (
            <View className="flex-row items-center gap-2">
              <Text
                className={cn(
                  "text-[17px] font-black tracking-tight",
                  isButtonDisabled ? "text-gray-300" : "text-white",
                )}
              >
                Sign In to Dashboard
              </Text>
              <ChevronRight
                size={20}
                color={isButtonDisabled ? "#D1D5DB" : "#FFFFFF"}
                strokeWidth={3}
              />
            </View>
          )}
        </Pressable>

        {/* Quick Prefill helper in DEV */}
        {demo && (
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
        )}
      </View>
    </View>
  );
};

export default RestaurantLoginForm;
