import React, { useEffect, useMemo, useRef, useState } from "react";
import { BackHandler, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { driverApi } from "@repo/api";
import { sileo, usePageSide } from "@repo/app-ui";
import { Button, Card, isOnPhone, uploadImage } from "@repo/app-ui/kit";
import { getErrorMessage } from "@repo/lib";
import { useAuthStore } from "@repo/store";
import { ArrowLeft, ChevronRight, KeyboardAwareScreen, MotiView, Pressable, useSwipeConfirmation } from "@repo/ui";
import { useLogout } from "@/features/auth/session";
import { FormFields } from "@/shared/form/FormFields";
import { issuesOf, type FormValues } from "@/shared/form/fields";
import { AccountSteps } from "./AccountSteps";
import { applicationOf } from "./application";
import { START, STEPS } from "./steps";
import { StepBar } from "./StepBar";
import { TermsStep, isAgreed } from "./TermsStep";

/** To become a driver: first an account, then the documents step by step. */
export function RegisterScreen() {
  // Who has an account and has not applied yet goes on with the documents
  const [isInside, setIsInside] = useState(() => useAuthStore.getState().isAuthenticated);
  return isInside ? <Application /> : <AccountSteps onReady={() => setIsInside(true)} />;
}

function Application() {
  const insets = useSafeAreaInsets();
  const side = usePageSide(720);
  const { confirm } = useSwipeConfirmation();
  const logout = useLogout();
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
      description: "What you filled in so far will be lost. Your account stays.",
      confirmText: "Slide to leave",
      type: "warning",
      onConfirm: logout,
    });
  };
  /** The photos first. Those that arrived are not sent again when somebody has to try once more. */
  const send = async () => {
    const { user, setUser } = useAuthStore.getState();
    if (!user) throw new Error("Please log in again.");
    const photos = Object.entries(values).filter(([, value]) => isOnPhone(value));
    const sent = await Promise.allSettled(
      photos.map(async ([id, uri]) => [id, (await uploadImage(uri, "driver")) ?? ""] as const),
    );
    const complete = {
      ...values,
      ...Object.fromEntries(sent.flatMap((photo) => (photo.status === "fulfilled" ? [photo.value] : []))),
    };
    setValues(complete);
    const failure = sent.find((photo) => photo.status === "rejected");
    if (failure) throw failure.reason;
    const application = applicationOf(Number(user.id), complete);
    await driverApi.apply(application);
    setUser({ ...user, name: application.user.name });
  };
  const next = async () => {
    if (!isLast) {
      setIndex(index + 1);
      setReached((n) => Math.max(n, index + 1));
      return;
    }
    setIsSending(true);
    try {
      await send();
      router.replace("/pending-review");
    } catch (error) {
      // Sent before, and only the answer was lost
      if (/already exists/i.test(String((error as { message?: unknown } | null)?.message)))
        return router.replace("/pending-review");
      sileo.error({ title: "Could not send your application", description: getErrorMessage(error) });
    } finally {
      setIsSending(false);
    }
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
