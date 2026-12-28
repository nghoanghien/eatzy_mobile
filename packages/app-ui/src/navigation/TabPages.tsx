import React, { useEffect, useRef, useState, type ReactNode } from "react";
import { Animated, StyleSheet, View } from "react-native";
import { createNavigatorFactory, TabRouter, useNavigationBuilder } from "@react-navigation/native";
import { withLayoutContext } from "expo-router";
import { PageVisibleContext } from "../ui/pageVisibility";
import { RAIL_SPACE, RailContext, useIsTablet } from "../ui/wide";
import { DrawnWhenSeen } from "../../modules/backdrop-blur";
import { tabTarget } from "./tabTarget";

/**
 * A new page is first drawn while it is as good as invisible: the very first drawing takes a quarter of a second, which
 * would otherwise come at the tap and leave the old page on screen for that long.
 */
const WARM_UP_MS = 1000;
/** Not one shade of a colour: all of them have the same name at the same place, and that adds up. */
const BARELY = 0.002;

interface TabNavigatorProps {
  initialRouteName?: string;
  /** Pages that are there, with a loader only, although they have not been opened yet. See `builtWhenOpened`. */
  readyPages: readonly string[];
  /** The menu is a `NavBar`, which stands at the left of the pages on a tablet. */
  hasRail?: boolean;
  /** Pages that go on below it, like a map. */
  underRail?: readonly string[];
  children: ReactNode;
}

/**
 * Tab navigator that keeps every page in the view tree and only changes its opacity. The one of React Navigation
 * hides a page with `display: "none"`, which removes its native views: each switch created them all again and left
 * an empty screen for up to three seconds.
 */
function TabNavigator({ initialRouteName, readyPages, hasRail, underRail, children }: TabNavigatorProps) {
  const rail = useIsTablet() && hasRail ? RAIL_SPACE : 0;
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
    tabTarget.set(focused);
  }, [focused]);

  return (
    <NavigationContent>
      <View style={styles.pages}>
        {state.routes.map((route) =>
          opened.has(route.name) || readyPages.includes(route.name) ? (
            <TabPage
              key={route.key}
              name={route.name}
              isFocused={route.name === focused}
              rail={underRail?.includes(route.name) ? 0 : rail}
            >
              {descriptors[route.key].render()}
            </TabPage>
          ) : null,
        )}
      </View>
    </NavigationContent>
  );
}

interface TabPageProps {
  name: string;
  isFocused: boolean;
  /** Kept free at the left. */
  rail: number;
  children: ReactNode;
}

function TabPage({ name, isFocused, rail, children }: TabPageProps) {
  // One page takes the place of the other within a single frame, as on the web. No `zIndex`: changing it makes the
  // renderer take the page out of the view tree and put it back.
  const [opacity] = useState(() => new Animated.Value(tabTarget.get() === name ? 1 : BARELY));
  useEffect(() => {
    const show = (target: string) =>
      Animated.timing(opacity, { toValue: target === name ? 1 : 0, duration: 0, useNativeDriver: true }).start();
    if (tabTarget.get() === name) show(name);
    const warmUp = setTimeout(() => show(tabTarget.get()), WARM_UP_MS);
    const unsubscribe = tabTarget.subscribe(show);
    return () => {
      clearTimeout(warmUp);
      unsubscribe();
    };
  }, [name, opacity]);
  return (
    // Nothing but the opacity on this view: any other change would also send the opacity it had before
    <Animated.View style={[StyleSheet.absoluteFill, { opacity }]} pointerEvents="box-none">
      <DrawnWhenSeen>
        {/* Not collapsable: with the props below React Native would take the whole page out and put it back in */}
        <View
          collapsable={false}
          style={rail > 0 ? [styles.page, { left: rail }] : styles.page}
          pointerEvents={isFocused ? "auto" : "none"}
          accessibilityElementsHidden={!isFocused}
          importantForAccessibility={isFocused ? "auto" : "no-hide-descendants"}
        >
          <RailContext.Provider value={rail}>
            <PageVisibleContext.Provider value={isFocused}>{children}</PageVisibleContext.Provider>
          </RailContext.Provider>
        </View>
      </DrawnWhenSeen>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  pages: { flex: 1, overflow: "hidden", backgroundColor: "#F7F7F7" },
  page: { ...StyleSheet.absoluteFillObject, backgroundColor: "#F7F7F7" },
});

export const TabPages = withLayoutContext(createNavigatorFactory(TabNavigator)().Navigator);
