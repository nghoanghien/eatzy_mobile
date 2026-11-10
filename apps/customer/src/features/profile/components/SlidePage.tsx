import React, { useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import { StyleSheet, useWindowDimensions } from "react-native";
import Animated, { useAnimatedStyle, useDerivedValue, withSpring, type SharedValue } from "react-native-reanimated";

const PAGE_SPRING = { damping: 25, stiffness: 180, mass: 0.8, overshootClamping: true };
const EXIT_MS = 600;

interface SlidePageProps {
  id: string;
  /** Pages that are open. Set on the tap itself, so that the page moves before React has rendered anything. */
  openPages: SharedValue<string[]>;
  isOpen: boolean;
  /** Build it now, off the screen, for a later tap. */
  isPrepared: boolean;
  children: ReactNode;
}

/** Full screen page of the Profile tab that slides in from the right and stays mounted next to it. */
export function SlidePage({ id, openPages, isOpen, isPrepared, children }: SlidePageProps) {
  const { width } = useWindowDimensions();
  const x = useDerivedValue(() => withSpring(openPages.value.includes(id) ? 0 : width, PAGE_SPRING), [id, width]);
  const slide = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));

  // Every visit starts afresh, as on the web where the page is built on opening
  const [visit, setVisit] = useState(0);
  const [, startTransition] = useTransition();
  const wasOpen = useRef(false);
  useEffect(() => {
    if (isOpen) {
      wasOpen.current = true;
      return;
    }
    if (!wasOpen.current) return;
    wasOpen.current = false;
    const timer = setTimeout(() => startTransition(() => setVisit((n) => n + 1)), EXIT_MS);
    return () => clearTimeout(timer);
  }, [isOpen, startTransition]);

  if (!isOpen && !isPrepared) return null;
  return (
    <Animated.View pointerEvents={isOpen ? "auto" : "none"} style={[styles.page, slide]}>
      <React.Fragment key={visit}>{children}</React.Fragment>
    </Animated.View>
  );
}

const styles = StyleSheet.create({ page: { ...StyleSheet.absoluteFillObject, backgroundColor: "#F7F7F7" } });
