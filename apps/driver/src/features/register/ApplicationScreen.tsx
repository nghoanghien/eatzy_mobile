import React, { useEffect, useMemo, useRef, useState } from "react";
import { StyleSheet, Text, View, type ScrollView } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Redirect, router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { driverApi } from "@repo/api";
import { sileo, useBackHandler, usePageSide } from "@repo/app-ui";
import { Button, Card, isOnPhone, uploadImage } from "@repo/app-ui/kit";
import { useMobileExitGuard } from "@repo/hooks";
import { getErrorMessage } from "@repo/lib";
import { useAuthStore } from "@repo/store";
import {
  ArrowLeft,
  ChevronRight,
  KeyboardAwareScreen,
  LogOut,
  MotiView,
  Pressable,
  useSwipeConfirmation,
} from "@repo/ui";
import { useLogout } from "@/features/auth/session";
import { FormFields } from "@/shared/form/FormFields";
import { firstOpen, issuesOf, type FormValues } from "@/shared/form/fields";
import { tellIncomplete } from "@/shared/tell";
import { applicationOf } from "./application";
import { clearDraft, dropPhoto, keepPhoto, loadDraft, lostPhotos, saveDraft } from "./draftStore";
import { START, STEPS } from "./steps";
import { StepBar } from "./StepBar";
import { TermsStep, isAgreed } from "./TermsStep";

/** The documents of somebody who has an account, step by step. */
export function ApplicationScreen() {
  // Logging out leads away by itself
  const [isSignedIn] = useState(() => useAuthStore.getState().isAuthenticated);
  return isSignedIn ? <Application /> : <Redirect href="/register" />;
}

/** Room above a field that the page scrolls to. */
const ABOVE_FIELD = 24;

function Application() {
  const insets = useSafeAreaInsets();
  const side = usePageSide(720);
  const { confirm } = useSwipeConfirmation();
  const logout = useLogout();
  const userId = useAuthStore((s) => s.user?.id);
  const [draft] = useState(loadDraft);
  const [opened, setOpened] = useState(draft?.index ?? 0);
  const [values, setValues] = useState<FormValues>(draft?.values ?? START);
  /** The step that somebody wanted to leave before it was complete. */
  const [checked, setChecked] = useState<string>();
  const scroller = useRef<ScrollView>(null);
  const content = useRef<View>(null);
  const places = useRef<Record<string, View | null>>({});
  /** How many photos have arrived, while they are sent. */
  const [sending, setSending] = useState<{ done: number; all: number } | null>(null);
  // Not past the first one that something is missing in, which may be a photo that has gone from the phone
  const reached = useMemo(() => firstOpen(STEPS, values), [values]);
  const index = Math.min(opened, reached);
  const step = STEPS[index]!;
  const isLast = index === STEPS.length - 1;
  const issues = useMemo(() => issuesOf(step.fields, values), [step, values]);

  /** Sent, or thrown away: what is still on its way to the draft must not bring it back. */
  const isOver = useRef(false);
  useEffect(() => {
    if (userId !== undefined && !isOver.current) saveDraft({ userId, index, values });
  }, [userId, index, values]);
  useEffect(() => {
    void lostPhotos(values).then((ids) => {
      if (ids.length) setValues((all) => ({ ...all, ...Object.fromEntries(ids.map((id) => [id, ""])) }));
    });
    // Only those of the draft
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const change = async (id: string, picked: string) => {
    const value = isOnPhone(picked) ? await keepPhoto(id, picked) : picked;
    if (value !== values[id]) dropPhoto(values[id]);
    setValues((all) => ({ ...all, [id]: value }));
  };
  const open = (to: number) => {
    setChecked(undefined);
    setOpened(to);
  };
  const leave = () =>
    confirm({
      title: "Log out?",
      description:
        "This removes what you filled in from this phone. To go on later, just close the app: everything is saved.",
      confirmText: "Slide to log out",
      type: "warning",
      onConfirm: () => {
        isOver.current = true;
        return logout();
      },
    });
  const back = () => {
    if (!sending) open(index - 1);
  };
  useBackHandler(index > 0, back);
  useMobileExitGuard(index === 0, () =>
    sileo.success({ title: "Saved on this phone", description: "Press back again to exit.", duration: 2000 }),
  );

  /** The photos first. Those that arrived are not sent again when somebody has to try once more. */
  const send = async () => {
    const { user, setUser } = useAuthStore.getState();
    if (!user) throw new Error("Please log in again.");
    const photos = Object.entries(values).filter(([, value]) => isOnPhone(value));
    setSending({ done: 0, all: photos.length });
    const sent = await Promise.allSettled(
      photos.map(async ([id, uri]) => {
        const address = (await uploadImage(uri, "driver")) ?? "";
        setSending((now) => now && { ...now, done: now.done + 1 });
        return [id, address] as const;
      }),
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
  const finish = () => {
    isOver.current = true;
    clearDraft();
    router.replace("/pending-review");
  };
  const next = async () => {
    if (!isLast) {
      const [first] = Object.keys(issues);
      if (!first) return open(index + 1);
      setChecked(step.id);
      if (content.current)
        places.current[first]?.measureLayout(content.current, (_x, y) =>
          scroller.current?.scrollTo({ y: Math.max(0, y - ABOVE_FIELD), animated: true }),
        );
      return tellIncomplete("Look for the fields in red.");
    }
    try {
      await send();
      finish();
    } catch (error) {
      // Sent before, and only the answer was lost
      if (/already exists/i.test(String((error as { message?: unknown } | null)?.message))) return finish();
      sileo.error({
        title: "Could not send your application",
        description: `${getErrorMessage(error)} Everything is still saved on this phone.`,
      });
    } finally {
      setSending(null);
    }
  };

  return (
    <View className="flex-1 bg-[#F7F7F7]" style={{ paddingTop: insets.top }}>
      <StatusBar style="dark" />
      <View className="h-20 flex-row items-center gap-3" style={{ paddingHorizontal: side + 4 }}>
        <Pressable
          onPress={index > 0 ? back : leave}
          accessibilityRole="button"
          accessibilityLabel={index > 0 ? "Back" : "Log out"}
          className="h-10 w-10 items-center justify-center rounded-full border border-gray-100 bg-white active:scale-90"
          style={styles.back}
        >
          {index > 0 ? <ArrowLeft size={20} color="#374151" /> : <LogOut size={18} color="#374151" />}
        </Pressable>
        <View className="flex-1">
          <Text className="font-anton text-2xl font-bold uppercase leading-[34px] tracking-tight text-[#1A1A1A]">
            Partner Onboarding
          </Text>
          <Text className="mt-0.5 text-xs font-medium text-gray-400">Saved on this phone as you go</Text>
        </View>
      </View>
      <StepBar index={index} reached={reached} onOpen={(to) => !sending && open(to)} />
      {/* A new one for each step, so that it starts at the top */}
      <KeyboardAwareScreen
        key={step.id}
        ref={scroller}
        safeBottom={false}
        bottomOffset={24}
        contentContainerStyle={[styles.content, { paddingHorizontal: side }]}
      >
        <View ref={content} collapsable={false}>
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
              <TermsStep values={values} onChange={(id, value) => void change(id, value)} />
            ) : (
              <Card>
                <View className="gap-5">
                  <FormFields
                    fields={step.fields}
                    values={values}
                    issues={issues}
                    onChange={(id, value) => void change(id, value)}
                    showsAllIssues={checked === step.id}
                    places={places}
                  />
                </View>
              </Card>
            )}
          </MotiView>
        </View>
      </KeyboardAwareScreen>
      <View
        className="flex-row gap-3 rounded-t-[32px] bg-white pt-4"
        style={[styles.footer, { paddingHorizontal: side + 4, paddingBottom: insets.bottom + 12 }]}
      >
        {index > 0 ? <Button label="Back" look="plain" isWide={false} onPress={back} disabled={!!sending} /> : null}
        <Button
          label={
            !isLast ? "Next Step" : sending?.all ? `Sending ${sending.done} of ${sending.all}` : "Send Application"
          }
          icon={ChevronRight}
          isLoading={!!sending}
          disabled={isLast && !isAgreed(values)}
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
