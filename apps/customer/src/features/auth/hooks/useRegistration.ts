import { useCallback, useEffect, useState } from "react";
import { BackHandler, Keyboard } from "react-native";
import { authApi } from "@repo/api";
import { useAuthForm, useAuthSheet } from "@repo/app-ui";
import { emailVerificationSchema, getErrorMessage, userInfoSchema } from "@repo/lib";
import { ageOn } from "../utils/ageOn";

type Step = "email" | "details" | "otp" | "success";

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
  const { goTo: goToPage } = useAuthSheet();
  const [step, setStep] = useState<Step>("email");
  const emailForm = useAuthForm({ email: "" }, getEmailIssues);
  const info = useAuthForm(EMPTY, getInfoIssues);
  const [error, setError] = useState<string>();
  const [isLoading, setIsLoading] = useState(false);
  const email = emailForm.values.email.trim();

  const goTo = useCallback((next: Step) => {
    setError(undefined);
    setStep(next);
  }, []);
  const backToLogin = useCallback(() => goToPage("/(public)/login"), [goToPage]);

  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      const before = BEFORE[step];
      if (before) goTo(before);
      else backToLogin();
      return true;
    });
    return () => sub.remove();
  }, [step, goTo, backToLogin]);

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
      () => setStep("otp"),
    );
  };

  const verify = async (code: string) => {
    await authApi.verifyEmailOtp(email, code);
    setStep("success");
  };

  return {
    step,
    email,
    emailForm,
    info,
    error,
    isLoading,
    backToLogin,
    changeEmail: useCallback(() => goTo("email"), [goTo]),
    submitEmail,
    submitInfo,
    verify,
    resend: () => authApi.resendVerification(email),
  };
}
