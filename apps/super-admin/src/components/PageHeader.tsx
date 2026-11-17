import React, { useEffect, useRef, useState } from "react";
import { ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StickyBar, webTiming } from "@repo/app-ui";
import { MotiView, Pressable, Search, SlidersHorizontal, X, type LucideIcon } from "@repo/ui";

const ROW = 64;
const BADGES = 44;
const TYPING_MS = 400;

export interface HeaderAction {
  icon: LucideIcon;
  label: string;
  onPress: () => void;
  /** Black instead of white: the main thing to do on this page. */
  isMain?: boolean;
}

export interface HeaderBadge {
  key: string;
  label: string;
  onRemove: () => void;
}

interface PageHeaderProps {
  title: string;
  /** Under the title, for example how many there are. */
  note?: string;
  search?: { value: string; onChange: (text: string) => void; placeholder: string };
  filter?: { count: number; onPress: () => void };
  actions?: HeaderAction[];
  badges?: HeaderBadge[];
  onReset?: () => void;
}

/** Height of the header, for the space at the top of what scrolls under it. */
export function useHeaderHeight(hasBadges = false) {
  return useSafeAreaInsets().top + ROW + (hasBadges ? BADGES : 0) + 8;
}

/**
 * Title on the left and small buttons on the right, over the scrolling page. The search takes the place of the whole
 * row; the filters in use hang below it and are taken off with a tap.
 */
export function PageHeader({ title, note, search, filter, actions = [], badges = [], onReset }: PageHeaderProps) {
  const insets = useSafeAreaInsets();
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

  return (
    <StickyBar className="absolute left-0 right-0 top-0 z-30" style={{ paddingTop: insets.top }}>
      <View style={styles.row} className="flex-row items-center px-4">
        {isSearching && search ? (
          <MotiView
            key="search"
            from={{ opacity: 0, translateX: 24 }}
            animate={{ opacity: 1, translateX: 0 }}
            transition={webTiming(220)}
            className="flex-1 flex-row items-center gap-3"
          >
            <View className="h-12 flex-1 flex-row items-center rounded-2xl border border-gray-200 bg-white pl-4">
              <Search size={18} color="#78C841" strokeWidth={2.5} />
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
                className="h-full flex-1 px-3 text-[15px] font-semibold text-gray-900"
              />
              {text ? (
                <Pressable
                  onPress={() => {
                    setText("");
                    inputRef.current?.focus();
                  }}
                  hitSlop={8}
                  accessibilityLabel="Xóa chữ đã nhập"
                  className="h-full w-11 items-center justify-center"
                >
                  <X size={16} color="#6B7280" />
                </Pressable>
              ) : null}
            </View>
            <Pressable onPress={closeSearch} hitSlop={10} accessibilityRole="button">
              <Text className="text-sm font-bold text-gray-900">Hủy</Text>
            </Pressable>
          </MotiView>
        ) : (
          <MotiView
            key="title"
            from={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={webTiming(220)}
            className="flex-1 flex-row items-center justify-between"
          >
            <View className="flex-1 pr-3">
              <Text numberOfLines={1} className="font-anton text-[26px] leading-[34px] uppercase text-[#1A1A1A]">
                {title}
              </Text>
              {note ? (
                <Text numberOfLines={1} className="text-[11px] font-semibold text-gray-400">
                  {note}
                </Text>
              ) : null}
            </View>
            <View className="flex-row gap-2">
              {search ? <HeaderButton icon={Search} label="Tìm kiếm" onPress={() => setIsSearching(true)} /> : null}
              {filter ? (
                <HeaderButton icon={SlidersHorizontal} label="Bộ lọc" onPress={filter.onPress} count={filter.count} />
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
          contentContainerClassName="items-center gap-2 px-4"
        >
          {badges.map(({ key, label, onRemove }) => (
            <Pressable
              key={key}
              onPress={onRemove}
              accessibilityLabel={`Bỏ lọc ${label}`}
              className="h-8 flex-row items-center gap-1.5 rounded-full bg-[#1A1A1A] pl-3 pr-2 active:scale-95"
            >
              <Text className="text-xs font-bold text-white">{label}</Text>
              <X size={13} color="#A3E635" strokeWidth={3} />
            </Pressable>
          ))}
          {onReset ? (
            <Pressable onPress={onReset} hitSlop={8} className="px-2 active:opacity-60">
              <Text className="text-xs font-bold text-gray-500">Xóa hết</Text>
            </Pressable>
          ) : null}
        </ScrollView>
      ) : null}
    </StickyBar>
  );
}

function HeaderButton({ icon: Icon, label, onPress, isMain, count = 0 }: HeaderAction & { count?: number }) {
  const back = count > 0 ? "bg-lime-400" : isMain ? "bg-[#1A1A1A]" : "bg-white";
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={4}
      className={`h-11 w-11 items-center justify-center rounded-2xl active:scale-95 ${back}`}
      style={styles.button}
    >
      <Icon size={20} strokeWidth={2.4} color={isMain ? "#FFFFFF" : "#1A1A1A"} />
      {count > 0 ? (
        <View className="absolute -right-1 -top-1 h-[18px] min-w-[18px] items-center justify-center rounded-full bg-red-500 px-1">
          <Text className="text-[10px] font-black leading-[13px] text-white">{count}</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { height: ROW },
  badges: { height: BADGES, flexGrow: 0 },
  button: { boxShadow: "0 2px 8px rgba(0,0,0,0.06)" },
});
