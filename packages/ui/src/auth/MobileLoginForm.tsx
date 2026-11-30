import React, { useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
} from "react-native";
import { DottedText } from "../text/DottedText";
import { Button } from "../primitives/Button";
import { InputField } from "../forms/InputField";
import { ChevronRight, AlertCircle } from "../icons";
import Svg, { Path } from "react-native-svg";
import { cn } from "../tailwind";
import { useFocusChain } from "../keyboard";

export interface MobileLoginFormProps {
  onLogin: (data: { email: string; password: string }) => void;
  onForgotPassword?: () => void;
  onSignUp?: () => void;
  onGoogleLogin?: () => void;
  isLoading?: boolean;
  error?: string | null;
  appName?: string;
  defaultEmail?: string;
  defaultPassword?: string;
}

export const MobileLoginForm: React.FC<MobileLoginFormProps> = ({
  onLogin,
  onForgotPassword,
  onSignUp,
  onGoogleLogin,
  isLoading = false,
  error = null,
  appName,
  defaultEmail = "",
  defaultPassword = "",
}) => {
  const [email, setEmail] = useState(defaultEmail);
  const [password, setPassword] = useState(defaultPassword);
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({});

  const { getFocusProps } = useFocusChain(["email", "password"] as const);

  const validate = () => {
    const errors: { email?: string; password?: string } = {};
    if (!email.trim()) {
      errors.email = "Email is required";
    } else if (!email.includes("@")) {
      errors.email = "Invalid email format";
    }

    if (!password) {
      errors.password = "Password is required";
    } else if (password.length < 6) {
      errors.password = "Password must be at least 6 characters";
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = () => {
    if (validate()) {
      onLogin({ email: email.trim(), password });
    }
  };

  return (
    <View className="w-full">
      {/* Error Message Display */}
      {error && (
        <View className="bg-red-50 rounded-[20px] p-3.5 mb-5 flex-row items-center border border-red-100">
          <View className="w-8 h-8 rounded-full bg-red-100 items-center justify-center mr-3">
            <AlertCircle size={16} color="#DC2626" strokeWidth={2.5} />
          </View>
          <View className="flex-1">
            <Text className="text-[10px] font-black text-red-500 tracking-wider">LỖI ĐĂNG NHẬP</Text>
            <Text className="text-[13px] font-semibold text-red-700 mt-0.5">{error}</Text>
          </View>
        </View>
      )}

      {/* Input Fields */}
      <View className="mb-2">
        <InputField
          label="Email Address"
          placeholder="e-mail address"
          value={email}
          onChangeText={(text) => {
            setEmail(text);
            if (fieldErrors.email) setFieldErrors((prev) => ({ ...prev, email: undefined }));
          }}
          error={fieldErrors.email}
          keyboardType="email-address"
          autoCapitalize="none"
          {...getFocusProps("email")}
        />

        <InputField
          label="Password"
          placeholder="password"
          value={password}
          onChangeText={(text) => {
            setPassword(text);
            if (fieldErrors.password) setFieldErrors((prev) => ({ ...prev, password: undefined }));
          }}
          error={fieldErrors.password}
          secureTextEntry
          {...getFocusProps("password", { onSubmitEditing: handleSubmit })}
        />

        {/* Forgot password */}
        {onForgotPassword && (
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={onForgotPassword}
            className="flex-row items-center justify-end py-1.5 px-2"
          >
            <Text className="text-[11px] font-extrabold uppercase tracking-wider text-gray-400 mr-1">
              Lost your password?
            </Text>
            <ChevronRight size={14} color="#9CA3AF" strokeWidth={2.5} />
          </TouchableOpacity>
        )}
      </View>

      {/* Submit Button */}
      <View className="mt-4">
        <Button
          onPress={handleSubmit}
          isLoading={isLoading}
          variant="primary"
          size="lg"
        >
          Sign In
        </Button>

        {/* Divider */}
        <View className="flex-row items-center justify-center my-5">
          <View className="flex-1 h-px bg-gray-100" />
          <Text className="px-4 text-[10px] font-black tracking-widest text-gray-300">OR</Text>
          <View className="flex-1 h-px bg-gray-100" />
        </View>

        {/* Google Login */}
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={onGoogleLogin}
          className="h-14 bg-white rounded-[20px] border-2 border-gray-100 flex-row items-center justify-center shadow-xs"
        >
          <Svg width={20} height={20} viewBox="0 0 20 20">
            <Path d="M19.8 10.2273C19.8 9.51819 19.7364 8.83637 19.6182 8.18182H10V12.0491H15.4364C15.2 13.2909 14.5091 14.3364 13.4727 15.0545V17.5636H16.7818C18.7091 15.8182 19.8 13.2727 19.8 10.2273Z" fill="#4285F4" />
            <Path d="M10 20C12.7 20 14.9636 19.1045 16.7818 17.5636L13.4727 15.0545C12.6091 15.6682 11.4818 16.0227 10 16.0227C7.39545 16.0227 5.19091 14.2636 4.40455 11.9H0.963636V14.4909C2.77273 18.0818 6.10909 20 10 20Z" fill="#34A853" />
            <Path d="M4.40455 11.9C4.20455 11.2864 4.09091 10.6364 4.09091 9.97273C4.09091 9.30909 4.20455 8.65909 4.40455 8.04546V5.45455H0.963636C0.29091 6.79091 -0.0909119 8.33636 -0.0909119 9.97273C-0.0909119 11.6091 0.29091 13.1545 0.963636 14.4909L4.40455 11.9Z" fill="#FBBC05" />
            <Path d="M10 3.90909C11.6182 3.90909 13.0636 4.46818 14.2091 5.54545L17.1545 2.6C14.9545 0.554545 12.6909 -0.5 10 -0.5C6.10909 -0.5 2.77273 1.41818 0.963636 5.00909L4.40455 7.6C5.19091 5.23636 7.39545 3.90909 10 3.90909Z" fill="#EA4335" />
          </Svg>
          <Text className="ml-3 text-[13px] font-black text-gray-900 tracking-wider">CONTINUE WITH GOOGLE</Text>
        </TouchableOpacity>

        {/* Register footer */}
        {onSignUp && (
          <View className="flex-row items-center justify-center mt-6 pt-4 border-t border-black/5">
            <Text className="text-xs font-bold text-gray-400 uppercase tracking-wide">New to Eatzy? </Text>
            <TouchableOpacity onPress={onSignUp}>
              <DottedText className="text-xs font-black text-gray-900 uppercase tracking-wide" dotsClassName="border-gray-900">Create account</DottedText>
            </TouchableOpacity>
          </View>
        )}
      </View>
    </View>
  );
};

export const LoginForm = MobileLoginForm;
export default MobileLoginForm;
