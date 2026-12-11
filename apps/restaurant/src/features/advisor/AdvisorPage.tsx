import React, { useCallback, useRef, useState } from "react";
import { ScrollView, View } from "react-native";
import { useQueryClient } from "@tanstack/react-query";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  EmptyState,
  ItemSheet,
  PullToRefresh,
  ShimmerBox,
  sileo,
  useIsTablet,
  useItemSheetHandle,
  usePageSide,
  useReload,
  webTiming,
} from "@repo/app-ui";
import { LineTabs, NAV_SPACE, PageHeader, Tabs, useHeaderHeight, useNavOnScroll } from "@repo/app-ui/kit";
import { Clock, MessageCircle, MotiView, RefreshCw, Sparkles, Star, Truck, UtensilsCrossed } from "@repo/ui";
import { openStock } from "@/features/inventory/stockTab";
import { restaurantApi } from "@/services/restaurant-api";
import type { ReplyDraft } from "@/services/restaurant-api/advisor";
import { tellFailure } from "@/shared/tell";
import { BuyingView } from "./BuyingView";
import { ChatSheet } from "./ChatSheet";
import { DraftSheet } from "./DraftSheet";
import { HoursView } from "./HoursView";
import { MenuView } from "./MenuView";
import { ReviewsView } from "./ReviewsView";
import { TodayView } from "./TodayView";
import { useAdvisor } from "./useAdvisor";
import { useAdvisorChat } from "./useAdvisorChat";

const TABS = [
  { id: "today", label: "Today", icon: Sparkles },
  { id: "buying", label: "Buying", icon: Truck },
  { id: "reviews", label: "Reviews", icon: Star },
  { id: "menu", label: "Menu", icon: UtensilsCrossed },
  { id: "hours", label: "Hours", icon: Clock },
] as const;
type Tab = (typeof TABS)[number]["id"];

const TAB_ROW = 60;
/** On a phone they are words on the page. */
const LINE_ROW = 46;

export function AdvisorPage() {
  const insets = useSafeAreaInsets();
  const isTablet = useIsTablet();
  const top = useHeaderHeight() + (isTablet ? TAB_ROW : LINE_ROW);
  const side = usePageSide(1180);
  const onScroll = useNavOnScroll();
  const client = useQueryClient();
  const advisor = useAdvisor();
  const chat = useAdvisorChat();
  const { data, error, hasModel } = advisor;
  const [tab, setTab] = useState<Tab>("today");
  const [direction, setDirection] = useState(1);
  const scroll = useRef<ScrollView>(null);
  const { isReloading, reload } = useReload(advisor.reload);
  const { isReloading: isWriting, reload: writeAnew } = useReload(async () => {
    try {
      await advisor.writeAnew();
      sileo.success({ title: "New briefing", description: "With the latest figures of your store." });
    } catch (failure) {
      tellFailure("Could not write a new briefing", failure);
    }
  });

  const choose = (next: Tab) => {
    const at = (id: Tab) => TABS.findIndex((one) => one.id === id);
    setDirection(at(next) > at(tab) ? 1 : -1);
    setTab(next);
    scroll.current?.scrollTo({ y: 0, animated: false });
  };

  const { handle: chatSheet, open: openChat } = useItemSheetHandle<{ id: number }>();
  const { handle: draftSheet, open: openDraft } = useItemSheetHandle<ReplyDraft & { id: number }>();
  const [sentIds, setSentIds] = useState<ReadonlySet<number>>(new Set());
  const send = useCallback(
    async (reviewId: number, text: string) => {
      await restaurantApi.reviews.reply(reviewId, text, true);
      setSentIds((now) => new Set(now).add(reviewId));
      void client.invalidateQueries({ predicate: ({ queryKey }) => queryKey[4] === "reviews" });
    },
    [client],
  );

  const isBusy = isReloading || isWriting;
  return (
    <View className="flex-1 bg-[#F7F7F7]">
      <ScrollView
        ref={scroll}
        onScroll={onScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingTop: top, paddingHorizontal: side, paddingBottom: NAV_SPACE + insets.bottom }}
        refreshControl={<PullToRefresh onRefresh={reload} />}
      >
        {data && !isBusy ? (
          <MotiView
            key={tab}
            from={{ opacity: 0, translateX: 24 * direction }}
            animate={{ opacity: 1, translateX: 0 }}
            transition={webTiming(260)}
          >
            {tab === "today" ? (
              <TodayView data={data} advisor={advisor} onAsk={() => openChat({ id: 1 })} />
            ) : tab === "buying" ? (
              <BuyingView data={data} />
            ) : tab === "reviews" ? (
              <ReviewsView
                data={data}
                sentIds={sentIds}
                onDraft={(draft) => openDraft({ ...draft, id: draft.reviewId })}
              />
            ) : tab === "menu" ? (
              <MenuView data={data} />
            ) : (
              <HoursView data={data} onHours={() => openStock("hours")} />
            )}
          </MotiView>
        ) : error && !isBusy ? (
          <EmptyState
            className="py-16"
            icon={Sparkles}
            title="The advisor is not available"
            description="Check your connection and try again in a moment."
            buttonText="Try again"
            onButtonPress={() => void reload()}
          />
        ) : (
          <AdvisorShimmer isTablet={isTablet} />
        )}
      </ScrollView>
      <PageHeader
        title="Advisor"
        actions={[
          {
            icon: RefreshCw,
            label: "Write a new briefing",
            text: "New briefing",
            onPress: () => !isBusy && void writeAnew(),
          },
          {
            icon: MessageCircle,
            label: "Ask the advisor",
            text: "Ask",
            onPress: () => openChat({ id: 1 }),
            isMain: true,
          },
        ]}
        below={
          isTablet ? (
            <View className="px-4 pb-3">
              <Tabs tabs={TABS} value={tab} onChange={choose} />
            </View>
          ) : (
            <View className="px-3">
              <LineTabs tabs={TABS} value={tab} onChange={choose} />
            </View>
          )
        }
      />
      <ItemSheet handle={chatSheet} first={CHAT} delay={2200}>
        {(sheet) =>
          sheet.isPrepared || sheet.isInUse ? <ChatSheet sheet={sheet} chat={chat} hasModel={hasModel} /> : null
        }
      </ItemSheet>
      <ItemSheet handle={draftSheet} first={null} delay={0} isKeyed>
        {(sheet, formKey) =>
          sheet.item ? <DraftSheet key={formKey} sheet={sheet} draft={sheet.item} onSend={send} /> : null
        }
      </ItemSheet>
    </View>
  );
}

const CHAT = { id: 1 };

const AdvisorShimmer = ({ isTablet }: { isTablet: boolean }) => (
  <View className="gap-3">
    {isTablet ? (
      <ShimmerBox className="h-[230px] rounded-[36px]" />
    ) : (
      <View className="gap-2.5 px-2 pt-2">
        <ShimmerBox tone="gray100" className="h-3.5 w-28 rounded-md" />
        <ShimmerBox className="h-5 w-11/12 rounded-md" />
        <ShimmerBox className="h-5 w-3/5 rounded-md" />
      </View>
    )}
    <ShimmerBox tone="gray100" className="ml-2 mt-2 h-5 w-24 rounded-md" />
    <ShimmerBox tone="gray100" className="h-[210px] rounded-[32px]" />
    <ShimmerBox tone="gray100" className="h-[150px] rounded-[32px]" />
  </View>
);
