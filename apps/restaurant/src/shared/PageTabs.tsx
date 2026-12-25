import React, { type ComponentProps } from "react";
import { View } from "react-native";
import { LineTabs } from "@repo/app-ui/kit";

/** What they take below the header. */
export const PAGE_TABS = 52;
/** The page dissolves over that height below them. */
export const TABS_FADE = 24;

/** The parts of a page, below its header: from edge to edge on a phone, in the middle of a tablet. */
export const PageTabs = <T extends string>(props: ComponentProps<typeof LineTabs<T>>) => (
  <View className="w-full max-w-[560px] self-center px-3">
    <LineTabs {...props} />
  </View>
);
