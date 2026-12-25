import { useCallback, useEffect, useState } from "react";
import { BackHandler, Keyboard } from "react-native";
import { router } from "expo-router";
import { emailVerificationSchema } from "@repo/lib";
import { DEMO_CREDENTIALS } from "../constants/authConstants";
import { useAuthDrawer } from "../context/AuthDrawerContext";
import { useAuthForm } from "./useAuthForm";

type Step = "email" | "otp" | "details" | "success";

const getIssues = (values: { email: string }) =>
  emailVerificationSchema.safeParse({ email: values.email.trim() }).error?.issues;
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Email, code, details and success steps shared by the register and recovery sheets. */
export function useEmailCodeSteps() {
  const { animateExit } = useAuthDrawer();
  const [step, setStep] = useState<Step>("email");
  const [otp, setOtp] = useState("");
  const [otpError, setOtpError] = useState<string>();
  const [isLoading, setIsLoading] = useState(false);
  const emailForm = useAuthForm({ email: "" }, getIssues);

  const backToLogin = useCallback(() => animateExit(() => router.replace("/(public)/login")), [animateExit]);
  const changeEmail = useCallback(() => setStep("email"), []);

  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (step === "otp") setStep("email");
      else if (step === "details") setStep("otp");
      else backToLogin();
      return true;
    });
    return () => sub.remove();
  }, [step, backToLogin]);

  // The server has no register / recovery calls yet; the waits match the web
  const sendCode = async () => {
    if (!emailForm.isValid || isLoading) return;
    Keyboard.dismiss();
    setIsLoading(true);
    await wait(1500);
    setIsLoading(false);
    setStep("otp");
  };

  const verifyCode = async () => {
    if (isLoading) return;
    if (otp.length !== 6) return setOtpError("Vui lòng nhập đầy đủ 6 số OTP");
    Keyboard.dismiss();
    setIsLoading(true);
    setOtpError(undefined);
    await wait(1000);
    setIsLoading(false);
    if (otp === DEMO_CREDENTIALS.demoOtp) setStep("details");
    else setOtpError("Mã OTP không chính xác");
  };

  const finish = async () => {
    if (isLoading) return;
    Keyboard.dismiss();
    setIsLoading(true);
    await wait(1500);
    setIsLoading(false);
    setStep("success");
  };

  return {
    step,
    email: emailForm.values.email.trim(),
    emailForm,
    otp,
    setOtp,
    otpError,
    isLoading,
    backToLogin,
    changeEmail,
    sendCode,
    verifyCode,
    finish,
  };
}
