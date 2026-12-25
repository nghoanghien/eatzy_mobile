import React, { useCallback, useRef, useState } from "react";
import { ScrollView, View, useWindowDimensions } from "react-native";
import { useQueryClient } from "@tanstack/react-query";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  Columns,
  EmptyState,
  ItemSheet,
  PullToRefresh,
  ShimmerBox,
  sileo,
  useColumns,
  useIsTablet,
  useItemSheetHandle,
  usePageSide,
  useReload,
} from "@repo/app-ui";
import { NAV_SPACE, PageHeader, Panes, useHeaderHeight, useNavOnScroll } from "@repo/app-ui/kit";
import { MessageCircle, RefreshCw, Sparkles } from "@repo/ui";
import { openStock } from "@/features/inventory/stockTab";
import { restaurantApi } from "@/services/restaurant-api";
import type { ReplyDraft } from "@/services/restaurant-api/advisor";
import { Centred, Figures } from "@/features/reports/ReportKit";
import { PAGE_TABS, PageTabs, TABS_FADE } from "@/shared/PageTabs";
import { tellFailure } from "@/shared/tell";
import { BuyingView } from "./BuyingView";
import { ChatSheet } from "./ChatSheet";
import { DraftSheet } from "./DraftSheet";
import { HoursView } from "./HoursView";
import { KINDS_WIDTH, MenuView } from "./MenuView";
import { ReviewsView } from "./ReviewsView";
import { BRIEF_WIDTH, TodayView } from "./TodayView";
import { useAdvisor } from "./useAdvisor";
import { useAdvisorChat } from "./useAdvisorChat";

const TABS = [
  { id: "today", label: "Today" },
  { id: "buying", label: "Buying" },
  { id: "reviews", label: "Reviews" },
  { id: "menu", label: "Menu" },
  { id: "hours", label: "Hours" },
] as const;
type Tab = (typeof TABS)[number]["id"];

export function AdvisorPage() {
  const client = useQueryClient();
  const advisor = useAdvisor();
  const chat = useAdvisorChat();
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
  return (
    <View className="flex-1 bg-[#F7F7F7]">
      <Parts
        advisor={advisor}
        sentIds={sentIds}
        onAsk={() => openChat(CHAT)}
        onDraft={(draft) => openDraft({ ...draft, id: draft.reviewId })}
      />
      <ItemSheet handle={chatSheet} first={CHAT} delay={2200}>
        {(sheet) =>
          sheet.isPrepared || sheet.isInUse ? <ChatSheet sheet={sheet} chat={chat} hasModel={advisor.hasModel} /> : null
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

interface PartsProps {
  advisor: ReturnType<typeof useAdvisor>;
  /** Of the reviews that were answered here. */
  sentIds: ReadonlySet<number>;
  onAsk: () => void;
  onDraft: (draft: ReplyDraft) => void;
}

/** Apart from the sheets, which a tap on a tab would draw again as well. */
function Parts({ advisor, sentIds, onAsk, onDraft }: PartsProps) {
  const insets = useSafeAreaInsets();
  const top = useHeaderHeight() + PAGE_TABS;
  const side = usePageSide(1180);
  const onScroll = useNavOnScroll();
  const { data, error } = advisor;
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

  const isBusy = isReloading || isWriting;
  // The two columns of today end where the screen does, and scroll apart from each other
  const window = useWindowDimensions();
  const [height, setHeight] = useState(window.height);
  const hasColumns = useColumns(360, 2) > 1;
  const isFitted = hasColumns && tab === "today" && !!data && !isBusy;
  return (
    <>
      <ScrollView
        ref={scroll}
        onScroll={onScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        onLayout={(e) => setHeight(e.nativeEvent.layout.height)}
        contentContainerStyle={{
          paddingTop: top,
          paddingHorizontal: side,
          paddingBottom: isFitted ? 0 : NAV_SPACE + insets.bottom,
        }}
        refreshControl={<PullToRefresh onRefresh={reload} />}
      >
        {data && !isBusy ? (
          <Panes value={tab} direction={direction} waiting={<AdvisorShimmer tab={tab} />}>
            {(id) =>
              id === "today" ? (
                <TodayView
                  data={data}
                  advisor={advisor}
                  onAsk={onAsk}
                  // One less: a rounded height could still be scrolled by a hair
                  height={hasColumns ? Math.max(LEAST_HEIGHT, Math.floor(height - top) - 1) : undefined}
                />
              ) : id === "buying" ? (
                <BuyingView data={data} />
              ) : id === "reviews" ? (
                <ReviewsView data={data} sentIds={sentIds} onDraft={onDraft} />
              ) : id === "menu" ? (
                <MenuView data={data} />
              ) : (
                <HoursView data={data} onHours={() => openStock("hours")} />
              )
            }
          </Panes>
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
          <AdvisorShimmer tab={tab} />
        )}
      </ScrollView>
      <PageHeader
        title="Advisor"
        fade={TABS_FADE}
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
            onPress: onAsk,
            isMain: true,
          },
        ]}
        below={<PageTabs tabs={TABS} value={tab} onChange={choose} />}
      />
    </>
  );
}

const CHAT = { id: 1 };
/** The columns of today do not get lower than that. */
const LEAST_HEIGHT = 420;

/** The shapes of each part, few enough to be there right after a tap. */
function AdvisorShimmer({ tab }: { tab: Tab }) {
  const isTablet = useIsTablet();
  const cards = (
    <Columns>
      {CARDS[tab].map((className, i) => (
        <ShimmerBox key={i} tone="gray100" className={`rounded-[32px] ${className}`} />
      ))}
    </Columns>
  );
  if (tab === "menu" && isTablet)
    return (
      <View className="gap-3">
        <Centred most={KINDS_WIDTH}>
          <View className="flex-row gap-2">
            {[0, 1, 2, 3].map((i) => (
              <ShimmerBox key={i} tone="gray100" className="h-[88px] flex-1 rounded-[24px]" />
            ))}
          </View>
        </Centred>
        {cards}
      </View>
    );
  if (tab === "menu") return cards;
  return (
    <View className="gap-3">
      {tab === "today" ? (
        <>
          <View className="gap-2.5 px-2 pt-2" style={{ maxWidth: BRIEF_WIDTH }}>
            <ShimmerBox tone="gray100" className="h-3.5 w-28 rounded-md" />
            <ShimmerBox className="h-5 w-11/12 rounded-md" />
            <ShimmerBox className="h-5 w-3/5 rounded-md" />
          </View>
          <ShimmerBox tone="gray100" className="ml-2 mt-2 h-5 w-24 rounded-md" />
        </>
      ) : tab === "hours" && isTablet ? null : (
        <Figures>
          <ShimmerBox tone="gray100" className="h-[118px] flex-1 rounded-[32px]" />
          <ShimmerBox tone="gray100" className="h-[118px] flex-1 rounded-[32px]" />
        </Figures>
      )}
      {cards}
    </View>
  );
}

const CARDS: Record<Tab, string[]> = {
  today: ["h-[210px]", "h-[380px]", "h-[150px]"],
  buying: ["h-[170px]", "h-[170px]", "h-[170px]", "h-[170px]"],
  reviews: ["h-[190px]", "h-[260px]"],
  menu: ["h-[420px]", "h-[300px]"],
  hours: ["h-[300px]", "h-[240px]"],
};
