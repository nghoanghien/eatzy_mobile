import React, { useEffect, useRef, useState, type ReactNode } from "react";
import { ScrollView, StyleSheet, Text, TextInput, View, type LayoutChangeEvent } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { SearchField, StickyBar, WideButton, useIsTablet, useSide, webTiming, type HeaderAction } from "..";
import { Filter, MotiView, Pressable, Search, X, type LucideIcon } from "@repo/ui";

export type { HeaderAction };

const ROW = 64;
/** On a tablet, with the search field in it. */
const WIDE_ROW = 80;
/** The search field is in the middle of the page only where it keeps this width. */
const LEAST_SEARCH = 300;
const GAP = 12;
const BADGES = 44;
const TYPING_MS = 400;

export interface HeaderBadge {
  key: string;
  label: string;
  onRemove: () => void;
}

interface PageHeaderProps {
  /** Without it the search takes the whole row of a tablet. */
  title?: string;
  search?: { value: string; onChange: (text: string) => void; placeholder: string };
  filter?: { count: number; onPress: () => void };
  actions?: HeaderAction[];
  badges?: HeaderBadge[];
  onReset?: () => void;
  /** Another row below the title, for what the page can jump to. */
  below?: ReactNode;
  /** How far below itself its background fades out, for a page that needs more room there. */
  fade?: number;
  /** In front of the buttons, where a tablet has room for it. */
  aside?: ReactNode;
}

/** Height of the header, for the space at the top of what scrolls under it. */
export function useHeaderHeight(hasBadges = false) {
  const row = useIsTablet() ? WIDE_ROW : ROW;
  return useSafeAreaInsets().top + row + (hasBadges ? BADGES : 0) + 8;
}

/**
 * Title on the left and small buttons on the right, over the scrolling page. The search takes the place of the whole
 * row; the filters in use hang below it and are taken off with a tap. A tablet has room for the search field between
 * the two, and for the names of the buttons.
 */
export function PageHeader(props: PageHeaderProps) {
  const { title, search, filter, actions = [], badges = [], onReset, below, aside, fade } = props;
  const insets = useSafeAreaInsets();
  const isTablet = useIsTablet();
  const side = useSide();
  const [isSearching, setIsSearching] = useState(false);
  const [text, setText] = useState("");
  const inputRef = useRef<TextInput>(null);
  const report = useRef(search?.onChange);
  report.current = search?.onChange;

  // One question to the server when the typing stops, not one for each letter
  const wanted = text.trim();
  const applied = search?.value ?? "";
  useEffect(() => {
    if (wanted === applied) return;
    const timer = setTimeout(() => report.current?.(wanted), wanted ? TYPING_MS : 0);
    return () => clearTimeout(timer);
  }, [applied, wanted]);

  const closeSearch = () => {
    setText("");
    setIsSearching(false);
  };

  // The page shows another list now, so what was typed for the last one goes
  const about = search?.placeholder;
  const [asked, setAsked] = useState(about);
  if (asked !== about) {
    setAsked(about);
    closeSearch();
  }

  return (
    <StickyBar className="absolute left-0 right-0 top-0 z-30" style={{ paddingTop: insets.top }} fade={fade}>
      <View
        style={[isTablet ? styles.wideRow : styles.row, { paddingHorizontal: side }]}
        className="flex-row items-center"
      >
        {isTablet ? (
          <WideRow
            title={title}
            field={
              search ? (
                <SearchField
                  isBar
                  value={text}
                  onChangeText={setText}
                  onSubmit={() => search.onChange(wanted)}
                  onClear={() => setText("")}
                  placeholder={search.placeholder}
                />
              ) : null
            }
          >
            {aside}
            {filter ? <WideButton icon={Filter} label="Filters" onPress={filter.onPress} count={filter.count} /> : null}
            {actions.map((action) => (
              <WideButton key={action.label} {...action} />
            ))}
          </WideRow>
        ) : isSearching && search ? (
          <MotiView
            key="search"
            from={{ opacity: 0, translateY: -10 }}
            animate={{ opacity: 1, translateY: 0 }}
            transition={webTiming(220)}
            className="flex-1 flex-row items-center gap-1"
          >
            <View
              className="h-11 flex-1 flex-row items-center rounded-2xl border border-lime-500 bg-white pl-3.5"
              style={styles.field}
            >
              <Search size={17} color="#9CA3AF" strokeWidth={2.4} />
              <TextInput
                ref={inputRef}
                autoFocus
                value={text}
                onChangeText={setText}
                onSubmitEditing={() => search.onChange(wanted)}
                placeholder={search.placeholder}
                placeholderTextColor="#9CA3AF"
                returnKeyType="search"
                autoCorrect={false}
                accessibilityLabel={search.placeholder}
                className="h-full flex-1 px-2.5 text-[15px] font-semibold tracking-tight text-[#1A1A1A]"
              />
              {text ? (
                <Pressable
                  onPress={() => {
                    setText("");
                    inputRef.current?.focus();
                  }}
                  hitSlop={8}
                  accessibilityLabel="Clear the text"
                  className="h-full w-10 items-center justify-center active:opacity-60"
                >
                  <View className="h-5 w-5 items-center justify-center rounded-full bg-gray-200">
                    <X size={12} color="#6B7280" strokeWidth={2.6} />
                  </View>
                </Pressable>
              ) : null}
            </View>
            <Pressable
              onPress={closeSearch}
              hitSlop={6}
              accessibilityRole="button"
              className="h-11 justify-center px-3 active:opacity-60"
            >
              <Text className="text-[13px] font-bold text-gray-500">Cancel</Text>
            </Pressable>
          </MotiView>
        ) : (
          <MotiView
            key="title"
            from={{ opacity: 0, translateY: 10 }}
            animate={{ opacity: 1, translateY: 0 }}
            transition={webTiming(220)}
            className="flex-1 flex-row items-center justify-between gap-3 pl-2"
          >
            <Text
              numberOfLines={1}
              className="flex-1 font-anton text-[26px] font-bold uppercase leading-[34px] tracking-tight text-gray-900"
            >
              {title}
            </Text>
            <View className="flex-row gap-2">
              {search ? <HeaderButton icon={Search} label="Search" onPress={() => setIsSearching(true)} /> : null}
              {filter ? (
                <HeaderButton icon={Filter} label="Filters" onPress={filter.onPress} count={filter.count} />
              ) : null}
              {actions.map((action) => (
                <HeaderButton key={action.label} {...action} />
              ))}
            </View>
          </MotiView>
        )}
      </View>
      {badges.length > 0 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.badges}
          contentContainerClassName="items-center gap-2"
          contentContainerStyle={{ paddingHorizontal: side }}
        >
          {badges.map(({ key, label, onRemove }) => (
            <Pressable
              key={key}
              onPress={onRemove}
              accessibilityLabel={`Remove filter ${label}`}
              className="h-8 flex-row items-center gap-1.5 rounded-full bg-[#1A1A1A] pl-3 pr-2 active:scale-95"
            >
              <Text className="text-xs font-bold text-white">{label}</Text>
              <X size={13} color="#A3E635" strokeWidth={3} />
            </Pressable>
          ))}
          {onReset ? (
            <Pressable onPress={onReset} hitSlop={8} className="px-2 active:opacity-60">
              <Text className="text-xs font-bold text-gray-500">Clear all</Text>
            </Pressable>
          ) : null}
        </ScrollView>
      ) : null}
      {below}
    </StickyBar>
  );
}

interface WideRowProps {
  title?: string;
  field: ReactNode;
  /** At the right. */
  children: ReactNode;
}

/** The search field is in the middle of the page, unless what is next to it leaves too little room for that. */
function WideRow({ title, field, children }: WideRowProps) {
  // In line with what is below it, once that has room at its side
  const inset = useSide() > 12 ? "" : "pl-2";
  const [row, setRow] = useState(0);
  const [left, setLeft] = useState(0);
  const [right, setRight] = useState(0);
  const widest = Math.max(left, right);
  const side = title && row - 2 * (widest + GAP) >= LEAST_SEARCH ? { minWidth: widest } : undefined;
  const measure = (set: (width: number) => void) => (e: LayoutChangeEvent) =>
    set(Math.ceil(e.nativeEvent.layout.width));
  return (
    <View className="flex-1 flex-row items-center" style={styles.wide} onLayout={measure(setRow)}>
      {title ? (
        <View className={field ? "items-start" : "flex-1 items-start"} style={side}>
          <View onLayout={measure(setLeft)}>
            <Text
              numberOfLines={1}
              className={`${inset} font-anton text-[28px] font-bold uppercase leading-[38px] tracking-tight text-gray-900`}
            >
              {title}
            </Text>
          </View>
        </View>
      ) : null}
      {field ? (
        <View className="min-w-0 flex-1 items-center">
          <View className={`w-full ${title ? "max-w-[560px]" : ""}`}>{field}</View>
        </View>
      ) : null}
      <View className="items-end" style={side}>
        <View className="flex-row items-center gap-2" onLayout={measure(setRight)}>
          {children}
        </View>
      </View>
    </View>
  );
}

function HeaderButton({ icon: Icon, label, onPress, isMain, count = 0 }: HeaderAction & { count?: number }) {
  const isOn = isMain || count > 0;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={count > 0 ? `${label}, ${count} in use` : label}
      hitSlop={4}
      className={`h-10 w-10 items-center justify-center rounded-2xl border-2 active:scale-95 ${
        isOn ? "border-lime-400 bg-lime-500" : "border-gray-200 bg-[#EAECEF]"
      }`}
      style={isOn ? styles.buttonOn : styles.button}
    >
      <Icon size={20} strokeWidth={2.8} color={isOn ? "#FFFFFF" : "#9CA3AF"} />
      {count > 0 ? (
        <View className="absolute -right-2 -top-2 h-5 min-w-[20px] items-center justify-center rounded-full border-2 border-white bg-red-500 px-0.5">
          <Text className="text-[10px] font-bold leading-[13px] text-white">{count}</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { height: ROW },
  wideRow: { height: WIDE_ROW },
  wide: { gap: GAP },
  badges: { height: BADGES, flexGrow: 0 },
  field: { boxShadow: "0 1px 2px rgba(0,0,0,0.05)" },
  // Tailwind `shadow-md`
  button: { boxShadow: "0 4px 6px -1px rgba(0,0,0,0.1), 0 2px 4px -2px rgba(0,0,0,0.1)" },
  buttonOn: { boxShadow: "0 4px 6px -1px rgba(132,204,22,0.3), 0 2px 4px -2px rgba(132,204,22,0.3)" },
});
