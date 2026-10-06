import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
} from "react-native";
import { Button } from "../primitives/Button";
import { InputField } from "../forms/InputField";
import { Key, ChevronRight, AlertCircle } from "../icons";
import Svg, { Path } from "react-native-svg";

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
    <View style={styles.container}>
      {/* Error Message Display */}
      {error && (
        <View style={styles.errorBanner}>
          <View style={styles.errorIconCircle}>
            <AlertCircle size={16} color="#DC2626" strokeWidth={2.5} />
          </View>
          <View style={styles.errorTextContainer}>
            <Text style={styles.errorTitle}>LỖI ĐĂNG NHẬP</Text>
            <Text style={styles.errorDesc}>{error}</Text>
          </View>
        </View>
      )}

      {/* Input Fields */}
      <View style={styles.inputsSection}>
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
            style={styles.forgotBtn}
          >
            <Text style={styles.forgotText}>Lost your password?</Text>
            <ChevronRight size={14} color="#9CA3AF" strokeWidth={2.5} />
          </TouchableOpacity>
        )}
      </View>

      {/* Submit Button */}
      <View style={styles.actionsSection}>
        <Button
          onPress={handleSubmit}
          isLoading={isLoading}
          variant="primary"
          size="lg"
        >
          Sign In
        </Button>

        {/* Divider */}
        <View style={styles.dividerRow}>
          <View style={styles.dividerLine} />
          <Text style={styles.dividerText}>OR</Text>
          <View style={styles.dividerLine} />
        </View>

        {/* Google Login */}
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={onGoogleLogin}
          style={styles.googleBtn}
        >
          <Svg width={20} height={20} viewBox="0 0 20 20">
            <Path d="M19.8 10.2273C19.8 9.51819 19.7364 8.83637 19.6182 8.18182H10V12.0491H15.4364C15.2 13.2909 14.5091 14.3364 13.4727 15.0545V17.5636H16.7818C18.7091 15.8182 19.8 13.2727 19.8 10.2273Z" fill="#4285F4" />
            <Path d="M10 20C12.7 20 14.9636 19.1045 16.7818 17.5636L13.4727 15.0545C12.6091 15.6682 11.4818 16.0227 10 16.0227C7.39545 16.0227 5.19091 14.2636 4.40455 11.9H0.963636V14.4909C2.77273 18.0818 6.10909 20 10 20Z" fill="#34A853" />
            <Path d="M4.40455 11.9C4.20455 11.2864 4.09091 10.6364 4.09091 9.97273C4.09091 9.30909 4.20455 8.65909 4.40455 8.04546V5.45455H0.963636C0.29091 6.79091 -0.0909119 8.33636 -0.0909119 9.97273C-0.0909119 11.6091 0.29091 13.1545 0.963636 14.4909L4.40455 11.9Z" fill="#FBBC05" />
            <Path d="M10 3.90909C11.6182 3.90909 13.0636 4.46818 14.2091 5.54545L17.1545 2.6C14.9545 0.554545 12.6909 -0.5 10 -0.5C6.10909 -0.5 2.77273 1.41818 0.963636 5.00909L4.40455 7.6C5.19091 5.23636 7.39545 3.90909 10 3.90909Z" fill="#EA4335" />
          </Svg>
          <Text style={styles.googleBtnText}>CONTINUE WITH GOOGLE</Text>
        </TouchableOpacity>

        {/* Register footer */}
        {onSignUp && (
          <View style={styles.signUpRow}>
            <Text style={styles.newHereText}>New to Eatzy? </Text>
            <TouchableOpacity onPress={onSignUp}>
              <Text style={styles.createAccountText}>Create account</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    </View>
  );
};

export const LoginForm = MobileLoginForm;
export default MobileLoginForm;

const styles = StyleSheet.create({
  container: {
    width: "100%",
  },
  errorBanner: {
    backgroundColor: "#FEF2F2",
    borderRadius: 20,
    padding: 14,
    marginBottom: 20,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#FEE2E2",
  },
  errorIconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#FEE2E2",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  errorTextContainer: {
    flex: 1,
  },
  errorTitle: {
    fontSize: 10,
    fontWeight: "900",
    color: "#EF4444",
    letterSpacing: 1,
  },
  errorDesc: {
    fontSize: 13,
    fontWeight: "600",
    color: "#B91C1C",
    marginTop: 2,
  },
  inputsSection: {
    marginBottom: 8,
  },
  forgotBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    paddingVertical: 6,
    paddingHorizontal: 8,
  },
  forgotText: {
    fontSize: 11,
    fontWeight: "800",
    textTransform: "uppercase",
    letterSpacing: 1,
    color: "#9CA3AF",
    marginRight: 4,
  },
  actionsSection: {
    marginTop: 16,
  },
  dividerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginVertical: 20,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: "#F3F4F6",
  },
  dividerText: {
    paddingHorizontal: 16,
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 2,
    color: "#D1D5DB",
  },
  googleBtn: {
    height: 56,
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    borderWidth: 2,
    borderColor: "#F3F4F6",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  googleBtnText: {
    marginLeft: 12,
    fontSize: 13,
    fontWeight: "900",
    color: "#111827",
    letterSpacing: 1,
  },
  signUpRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 24,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: "rgba(0,0,0,0.04)",
  },
  newHereText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#9CA3AF",
    textTransform: "uppercase",
    letterSpacing: 0.8,
  },
  createAccountText: {
    fontSize: 12,
    fontWeight: "900",
    color: "#111827",
    textTransform: "uppercase",
    letterSpacing: 0.8,
    textDecorationLine: "underline",
  },
});
