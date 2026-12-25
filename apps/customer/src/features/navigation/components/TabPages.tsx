import React, { useEffect, useRef, type ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { createNavigatorFactory, TabRouter, useNavigationBuilder } from "@react-navigation/native";
import { withLayoutContext } from "expo-router";
import Animated, {
  Easing,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withDelay,
  withTiming,
} from "react-native-reanimated";
import { PageVisibleContext } from "@/components/ui/pageVisibility";
import { tabTarget } from "../tabTarget";

/** A new page is first drawn underneath the one on screen: the very first drawing takes a quarter of a second. */
const WARM_UP_MS = 1000;
const FADE = { duration: 150, easing: Easing.inOut(Easing.ease) };

interface TabNavigatorProps {
  initialRouteName?: string;
  /** Pages that are built although they have not been opened yet. */
  readyPages: readonly string[];
  children: ReactNode;
}

/**
 * Tab navigator that keeps every page in the view tree and only changes its opacity. The one of React Navigation
 * hides a page with `display: "none"`, which removes its native views: each switch created them all again and left
 * an empty screen for up to three seconds.
 */
function TabNavigator({ initialRouteName, readyPages, children }: TabNavigatorProps) {
  const { state, descriptors, NavigationContent } = useNavigationBuilder(TabRouter, {
    children,
    initialRouteName,
    backBehavior: "firstRoute",
  });
  const focused = state.routes[state.index].name;
  const opened = useRef(new Set<string>()).current;
  opened.add(focused);

  // Reached in another way than through the bar: Back, a link, the logo
  useEffect(() => {
    tabTarget.value = focused;
  }, [focused]);

  return (
    <NavigationContent>
      <View style={styles.pages}>
        {state.routes.map((route) =>
          opened.has(route.name) || readyPages.includes(route.name) ? (
            <TabPage key={route.key} name={route.name} isFocused={route.name === focused}>
              {descriptors[route.key].render()}
            </TabPage>
          ) : null,
        )}
      </View>
    </NavigationContent>
  );
}

function TabPage({ name, isFocused, children }: { name: string; isFocused: boolean; children: ReactNode }) {
  // The new page fades in over the old one, which goes once it is covered
  const isWarm = useSharedValue(0);
  useEffect(() => {
    isWarm.value = withDelay(WARM_UP_MS, withTiming(1, { duration: 0 }));
  }, [isWarm]);
  const opacity = useDerivedValue(() =>
    tabTarget.value === name
      ? withTiming(1, FADE)
      : withDelay(FADE.duration, withTiming(isWarm.value ? 0 : 1, { duration: 0 })),
  );
  const fade = useAnimatedStyle(() => ({ opacity: opacity.value, zIndex: tabTarget.value === name ? 1 : 0 }));
  return (
    <Animated.View
      style={[styles.page, fade]}
      pointerEvents={isFocused ? "auto" : "none"}
      accessibilityElementsHidden={!isFocused}
      importantForAccessibility={isFocused ? "auto" : "no-hide-descendants"}
    >
      <PageVisibleContext.Provider value={isFocused}>{children}</PageVisibleContext.Provider>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  pages: { flex: 1, overflow: "hidden", backgroundColor: "#F7F7F7" },
  page: { ...StyleSheet.absoluteFillObject, backgroundColor: "#F7F7F7" },
});

export const TabPages = withLayoutContext(createNavigatorFactory(TabNavigator)().Navigator);
