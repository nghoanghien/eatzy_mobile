import React, { useEffect, useMemo, useRef, useState } from "react";
import { BackHandler, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { AuthSheetHeader, usePageSide } from "@repo/app-ui";
import { Button, Card } from "@repo/app-ui/kit";
import { ArrowLeft, ChevronRight, KeyboardAwareScreen, MotiView, Pressable, useSwipeConfirmation } from "@repo/ui";
import { AuthHero } from "@/features/auth/AuthHero";
import { EmailCodeSteps } from "@/features/auth/EmailCodeSteps";
import { SLOGAN } from "@/features/auth/LoginScreen";
import { StepsDone } from "@/features/auth/StepsDone";
import { useEmailCode, wait } from "@/features/auth/useEmailCode";
import { FormFields } from "@/shared/form/FormFields";
import { issuesOf, type FormValues } from "@/shared/form/fields";
import { START, STEPS } from "./steps";
import { StepBar } from "./StepBar";
import { TermsStep, isAgreed } from "./TermsStep";

/** To become a driver: first the email address, then the documents step by step. */
export function RegisterScreen() {
  const [part, setPart] = useState<"email" | "verified" | "form">("email");
  const flow = useEmailCode(() => setPart("verified"));
  if (part === "form") return <Application />;
  return (
    <AuthHero>
      <AuthSheetHeader
        slogan={SLOGAN}
        action={part === "email" ? "Log in" : undefined}
        onAction={() => router.back()}
      />
      {part === "email" ? (
        <EmailCodeSteps flow={flow} title="Become a Partner" subtitle="We'll send a code to your email address." />
      ) : (
        <StepsDone
          title="Access Granted"
          subtitle="Next we need a few documents. Have your ID, license and vehicle papers at hand."
          buttonLabel="Start My Application"
          onPress={() => setPart("form")}
        />
      )}
    </AuthHero>
  );
}

function Application() {
  const insets = useSafeAreaInsets();
  const side = usePageSide(720);
  const { confirm } = useSwipeConfirmation();
  const [index, setIndex] = useState(0);
  const [reached, setReached] = useState(0);
  const [values, setValues] = useState<FormValues>(START);
  const [isSending, setIsSending] = useState(false);
  const step = STEPS[index]!;
  const isLast = index === STEPS.length - 1;
  const issues = useMemo(() => issuesOf(step.fields, values), [step, values]);
  const isReady = isLast ? isAgreed(values) : Object.keys(issues).length === 0;

  const change = (id: string, value: string) => setValues((all) => ({ ...all, [id]: value }));

  const back = () => {
    if (index > 0) return setIndex(index - 1);
    confirm({
      title: "Leave the application?",
      description: "What you filled in so far will be lost.",
      confirmText: "Slide to leave",
      type: "warning",
      onConfirm: () => router.back(),
    });
  };
  const next = async () => {
    if (!isLast) {
      setIndex(index + 1);
      setReached((n) => Math.max(n, index + 1));
      return;
    }
    setIsSending(true);
    await wait(1800);
    router.replace("/pending-review");
  };

  const latestBack = useRef(back);
  latestBack.current = back;
  useEffect(() => {
    const listener = BackHandler.addEventListener("hardwareBackPress", () => {
      latestBack.current();
      return true;
    });
    return () => listener.remove();
  }, []);

  return (
    <View className="flex-1 bg-[#F7F7F7]" style={{ paddingTop: insets.top }}>
      <StatusBar style="dark" />
      <View className="h-16 flex-row items-center gap-3" style={{ paddingHorizontal: side + 4 }}>
        <Pressable
          onPress={back}
          accessibilityLabel="Back"
          className="h-10 w-10 items-center justify-center rounded-full border border-gray-100 bg-white active:scale-90"
          style={styles.back}
        >
          <ArrowLeft size={20} color="#374151" />
        </Pressable>
        <Text className="flex-1 font-anton text-2xl font-bold uppercase leading-[34px] tracking-tight text-[#1A1A1A]">
          Partner Onboarding
        </Text>
      </View>
      <StepBar index={index} reached={reached} onOpen={setIndex} />
      {/* A new one for each step, so that it starts at the top */}
      <KeyboardAwareScreen
        key={step.id}
        safeBottom={false}
        bottomOffset={24}
        contentContainerStyle={[styles.content, { paddingHorizontal: side }]}
      >
        <MotiView
          from={{ opacity: 0, translateY: 12 }}
          animate={{ opacity: 1, translateY: 0 }}
          transition={{ type: "spring", stiffness: 300, damping: 30, mass: 0.5 }}
          className="gap-4"
        >
          <View className="flex-row items-center gap-4 px-2 pb-1 pt-3">
            <View className="h-14 w-14 items-center justify-center rounded-[22px] bg-[#1A1A1A]">
              <step.icon size={26} color="#A3E635" />
            </View>
            <View className="flex-1">
              <Text className="text-2xl font-black tracking-tight text-[#1A1A1A]">{step.title}</Text>
              <Text className="mt-0.5 text-[13px] font-medium text-gray-400">{step.subtitle}</Text>
            </View>
          </View>
          {isLast ? (
            <TermsStep values={values} onChange={change} />
          ) : (
            <Card>
              <View className="gap-5">
                <FormFields fields={step.fields} values={values} issues={issues} onChange={change} />
              </View>
            </Card>
          )}
        </MotiView>
      </KeyboardAwareScreen>
      <View
        className="flex-row gap-3 rounded-t-[32px] bg-white pt-4"
        style={[styles.footer, { paddingHorizontal: side + 4, paddingBottom: insets.bottom + 12 }]}
      >
        <Button label="Back" look="plain" isWide={false} onPress={back} disabled={isSending} />
        <Button
          label={isLast ? "Send Application" : "Next Step"}
          icon={ChevronRight}
          isLoading={isSending}
          disabled={!isReady}
          onPress={() => void next()}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  back: { boxShadow: "0 1px 2px rgba(0,0,0,0.05)" },
  content: { paddingTop: 4, paddingBottom: 32 },
  footer: { boxShadow: "0 -4px 20px rgba(0,0,0,0.05)" },
});
