import { useCallback, useEffect, useState } from "react";
import { BackHandler, Keyboard } from "react-native";
import { router } from "expo-router";
import { authApi } from "@repo/api";
import { useAuthForm } from "@repo/app-ui";
import { emailVerificationSchema, getErrorMessage, userInfoSchema } from "@repo/lib";
import { useAuthDrawer } from "../context/AuthDrawerContext";
import { ageOn } from "../utils/ageOn";

type Step = "email" | "details" | "otp" | "success";

/** The server sends no second code sooner than that. */
const RESEND_AFTER_S = 45;
const BEFORE: Partial<Record<Step, Step>> = { details: "email", otp: "details" };
const EMPTY = { fullName: "", phoneNumber: "", dateOfBirth: "", password: "", confirmPassword: "" };

const getEmailIssues = (values: { email: string }) =>
  emailVerificationSchema.safeParse({ email: values.email.trim() }).error?.issues;

const getInfoIssues = (values: typeof EMPTY) =>
  userInfoSchema.safeParse({
    ...values,
    fullName: values.fullName.trim(),
    phoneNumber: values.phoneNumber.trim(),
    // The schema reads DD/MM/YYYY and always wants a date, but the field is optional: check a valid one when empty
    dateOfBirth: values.dateOfBirth ? values.dateOfBirth.split("-").reverse().join("/") : "01/01/2000",
  }).error?.issues;

/** Email, details, then the code that the server sends once the account exists. */
export function useRegistration() {
  const { animateExit } = useAuthDrawer();
  const [step, setStep] = useState<Step>("email");
  const emailForm = useAuthForm({ email: "" }, getEmailIssues);
  const info = useAuthForm(EMPTY, getInfoIssues);
  const [otp, setOtp] = useState("");
  const [error, setError] = useState<string>();
  const [isLoading, setIsLoading] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const email = emailForm.values.email.trim();

  const goTo = useCallback((next: Step) => {
    setError(undefined);
    setStep(next);
  }, []);
  const backToLogin = useCallback(() => animateExit(() => router.replace("/(public)/login")), [animateExit]);

  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      const before = BEFORE[step];
      if (before) goTo(before);
      else backToLogin();
      return true;
    });
    return () => sub.remove();
  }, [step, goTo, backToLogin]);

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const timer = setTimeout(() => setSecondsLeft(secondsLeft - 1), 1000);
    return () => clearTimeout(timer);
  }, [secondsLeft]);

  const run = async (action: () => Promise<unknown>, onDone: () => void) => {
    if (isLoading) return;
    Keyboard.dismiss();
    setIsLoading(true);
    setError(undefined);
    try {
      await action();
      onDone();
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setIsLoading(false);
    }
  };

  const submitEmail = () => {
    if (emailForm.isValid) goTo("details");
  };

  const submitInfo = () => {
    if (!info.isValid) return;
    const { fullName, phoneNumber, dateOfBirth, password } = info.values;
    void run(
      () =>
        authApi.register({
          name: fullName.trim(),
          email,
          password,
          phoneNumber: phoneNumber.trim(),
          age: dateOfBirth ? ageOn(new Date(), dateOfBirth) : undefined,
        }),
      () => {
        setOtp("");
        setSecondsLeft(RESEND_AFTER_S);
        setStep("otp");
      },
    );
  };

  const verify = () => {
    if (otp.length === 6)
      void run(
        () => authApi.verifyEmailOtp(email, otp),
        () => setStep("success"),
      );
  };

  const resend = () =>
    void run(
      () => authApi.resendVerification(email),
      () => {
        setOtp("");
        setSecondsLeft(RESEND_AFTER_S);
      },
    );

  return {
    step,
    email,
    emailForm,
    info,
    otp,
    setOtp,
    error,
    isLoading,
    secondsLeft,
    backToLogin,
    changeEmail: useCallback(() => goTo("email"), [goTo]),
    submitEmail,
    submitInfo,
    verify,
    resend,
  };
}
