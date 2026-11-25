import { useCallback, useState } from "react";
import { Keyboard } from "react-native";
import { useAuthForm } from "@repo/app-ui";
import { emailVerificationSchema } from "@repo/lib";

/** The code that always works: these steps have no server behind them. */
const SAMPLE_CODE = "123456";

const getIssues = (values: { email: string }) =>
  emailVerificationSchema.safeParse({ email: values.email.trim() }).success
    ? undefined
    : [{ path: ["email"], message: "Enter a valid email address" }];

/** As long as a server would take. */
export const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** An email address, and the code that was sent to it: the first two steps of applying and of a new password. */
export function useEmailCode(onVerified: () => void) {
  const [step, setStep] = useState<"email" | "code">("email");
  const [code, setCode] = useState("");
  const [codeError, setCodeError] = useState<string>();
  const [isLoading, setIsLoading] = useState(false);
  const form = useAuthForm({ email: "" }, getIssues);

  const busy = async (ms: number) => {
    Keyboard.dismiss();
    setIsLoading(true);
    await wait(ms);
    setIsLoading(false);
  };

  const sendCode = async () => {
    if (!form.isValid || isLoading) return;
    await busy(1200);
    setStep("code");
  };
  const verify = async () => {
    if (code.length !== 6 || isLoading) return;
    setCodeError(undefined);
    await busy(900);
    if (code === SAMPLE_CODE) onVerified();
    else setCodeError("That code is not right");
  };
  const changeEmail = useCallback(() => {
    setCode("");
    setCodeError(undefined);
    setStep("email");
  }, []);

  return {
    step,
    form,
    email: form.values.email.trim(),
    code,
    setCode,
    codeError,
    isLoading,
    sendCode,
    verify,
    changeEmail,
  };
}

export type EmailCode = ReturnType<typeof useEmailCode>;
