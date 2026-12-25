import React, { useEffect, useState } from "react";
import { ActivityIndicator, Text, TextInput, View, ScrollView, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  DottedText,
  AnimatePresence,
  Check,
  ChevronRight,
  LoadingSpinner,
  LocateFixed,
  MapPin,
  MotiView,
  Navigation,
  Search,
  X,
  Pressable,
  useOverlaySettled,
} from "@repo/ui";
import { FocusRing } from "../ui/FocusRing";
import { SheetEntrance, useSheetAway } from "../ui/SheetAway";
import { useIsTablet } from "../ui/wide";
import { PlaceMap, type PlaceLanguage } from "./PlaceMap";
import type { usePlaceSearch } from "./usePlaceSearch";

interface PlacePickerViewProps {
  search: ReturnType<typeof usePlaceSearch>;
  language?: PlaceLanguage;
  title: string;
  subtitle: string;
  confirmText: string;
  onClose: () => void;
  onConfirm: () => void;
  confirmDisabled?: boolean;
  isProcessing?: boolean;
  /** Optional extra block under the header (e.g. address label input). */
  headerExtra?: React.ReactNode;
  /** Optional "use saved address" shortcut above the address summary. */
  onOpenSaved?: () => void;
  /** Optional small title above the address summary. */
  addressCaption?: string;
  /** Goes to where the phone is as soon as the map is there. */
  startsAtUser?: boolean;
  /** Of the window it is in. Without it, it takes the whole screen. */
  windowWidth?: number;
}

const FROM_ABOVE = { translateY: -50, opacity: 0 };
const FROM_BELOW = { translateY: 50, opacity: 0 };
/** On a tablet they are cards over the map, away from its edges. */
const TOP_WIDTH = 560;
const BOTTOM_WIDTH = 460;
const NO_INSETS = { top: 0, bottom: 0 };

/** The native map is heavy: it comes when the sheet has stopped, and goes once that is out of sight. */
function PickerMap({
  search,
  bottomInset,
  hintTop,
  language,
  startsAtUser,
}: Pick<PlacePickerViewProps, "search" | "language" | "startsAtUser"> & { bottomInset: number; hintTop?: number }) {
  const isSettled = useOverlaySettled();
  const isAway = useSheetAway();
  const [isMapVisible, setIsMapVisible] = useState(false);
  useEffect(() => {
    if (isSettled) setIsMapVisible(true);
    else if (isAway) setIsMapVisible(false);
  }, [isSettled, isAway]);
  const { startAtUser } = search;
  useEffect(() => {
    if (isMapVisible && startsAtUser) void startAtUser();
  }, [isMapVisible, startsAtUser, startAtUser]);

  return isMapVisible ? (
    <PlaceMap
      language={language}
      pickupPos={search.mapPosition}
      onPickupChange={search.handleMapPositionChange}
      onGrab={search.holdMap}
      flyVersion={search.flyVersion}
      bottomInset={bottomInset}
      hintTop={hintTop}
    />
  ) : (
    <View className="flex-1 items-center justify-center bg-gray-50 gap-2">
      <LoadingSpinner size={20} color="rgba(156,163,175,0.4)" />
      <Text className="text-[10px] font-medium text-gray-300">Loading Map...</Text>
    </View>
  );
}

/**
 * Full-screen "map behind two glass drawers" picker (mobile branch of the web
 * `LocationPickerModal` / `AddressFormModal`): header + search on top, address + confirm at the bottom. A tablet
 * leaves the map in sight all around them.
 */
export function PlacePickerView({
  search,
  language,
  title,
  subtitle,
  confirmText,
  onClose,
  onConfirm,
  confirmDisabled,
  isProcessing,
  headerExtra,
  onOpenSaved,
  addressCaption,
  startsAtUser,
  windowWidth,
}: PlacePickerViewProps) {
  const screen = useSafeAreaInsets();
  const insets = windowWidth ? NO_INSETS : screen;
  const [isSearchFocused, setIsSearchFocused] = useState(false);

  const footerHeight = 190 + insets.bottom;
  const isTablet = useIsTablet();
  const { width: screenWidth } = useWindowDimensions();
  const width = windowWidth ?? screenWidth;
  const top = isTablet ? insets.top + 20 : 0;
  // Without the results of a search, which push nothing away
  const [topHeight, setTopHeight] = useState(142);
  const place = (most: number) =>
    isTablet ? { width: most, left: Math.round((width - most) / 2) } : { left: 0, right: 0 };

  return (
    <View className="flex-1 bg-white">
      <View className="absolute inset-0">
        <PickerMap
          search={search}
          language={language}
          startsAtUser={startsAtUser}
          bottomInset={isTablet ? 0 : footerHeight / 2}
          hintTop={isTablet ? top + topHeight + 12 : undefined}
        />
      </View>

      {/* Locate-me button */}
      <View
        className="absolute"
        style={isTablet ? { right: 24, bottom: insets.bottom + 24 } : { right: 16, bottom: footerHeight + 16 }}
      >
        <Pressable
          onPress={() => void search.handleLocateUser()}
          disabled={search.isLocating}
          className="w-12 h-12 rounded-3xl bg-white/90 items-center justify-center active:scale-90 disabled:opacity-70"
          style={{ boxShadow: "0 20px 25px -5px rgba(0,0,0,0.1), 0 8px 10px -6px rgba(0,0,0,0.1)" }}
        >
          {search.isLocating ? <ActivityIndicator color="#4B5563" /> : <LocateFixed size={20} color="#374151" />}
        </Pressable>
      </View>

      {/* In the corner of the screen, away from the card with the search */}
      {isTablet ? (
        <View className="absolute z-20" style={{ right: 24, top }}>
          <Pressable
            onPress={onClose}
            accessibilityLabel="Close"
            className="h-14 w-14 items-center justify-center rounded-full bg-white active:scale-90"
            style={{ boxShadow: "0 8px 24px rgba(0,0,0,0.16)" }}
          >
            <X size={24} color="#374151" />
          </Pressable>
        </View>
      ) : null}

      {/* Top drawer */}
      <SheetEntrance from={FROM_ABOVE} className="absolute z-20" style={{ ...place(TOP_WIDTH), top }}>
        <View
          onLayout={({ nativeEvent }) => {
            if (search.suggestions.length === 0) setTopHeight(nativeEvent.layout.height);
          }}
          className={isTablet ? "rounded-[36px] bg-[#F7F7F7]/95 px-1.5 pb-1" : "rounded-b-[32px] bg-[#F7F7F7]/90"}
          style={{ paddingTop: isTablet ? 6 : insets.top, boxShadow: "0 10px 40px rgba(0,0,0,0.1)" }}
        >
          <View className="px-3 pt-3 flex-row items-center justify-between">
            <View className="flex-1 pr-3">
              <Text className="text-xl font-anton font-bold text-[#1A1A1A] uppercase">{title}</Text>
              <Text className="text-[12px] font-medium text-gray-400 mt-0.5">{subtitle}</Text>
            </View>
            {isTablet ? null : (
              <Pressable
                onPress={onClose}
                accessibilityLabel="Close"
                className="w-10 h-10 rounded-full bg-gray-100 items-center justify-center active:scale-90"
              >
                <X size={20} color="#6B7280" />
              </Pressable>
            )}
          </View>

          {headerExtra}

          <View className="p-3 px-2 pb-2 relative">
            <View className="relative justify-center">
              <View className="absolute left-5 z-10">
                {search.isSearching ? (
                  <ActivityIndicator size="small" color="#9CA3AF" />
                ) : (
                  <Search size={20} color="#9CA3AF" />
                )}
              </View>
              <FocusRing isFocused={isSearchFocused} radius={22} />
              {/* The box is not the input itself: Android forgets the padding of one with a shadow while it is typed in */}
              <View
                className="h-14 pl-14 pr-12 rounded-[22px] bg-slate-50/60 border-2 border-white"
                style={{ boxShadow: "inset 0 0 20px rgba(0,0,0,0.06)" }}
              >
                <TextInput
                  onFocus={() => setIsSearchFocused(true)}
                  onBlur={() => setIsSearchFocused(false)}
                  value={search.searchQuery}
                  onChangeText={search.handleSearchChange}
                  onSubmitEditing={() => {
                    if (search.suggestions[0]) search.handleSelectSuggestion(search.suggestions[0]);
                  }}
                  returnKeyType="search"
                  placeholder="Search address, building, street..."
                  placeholderTextColor="#9CA3AF"
                  className="flex-1 p-0 text-[15px] font-semibold tracking-tight text-[#1A1A1A]"
                />
              </View>
              {search.searchQuery ? (
                <Pressable
                  onPress={search.clearSearch}
                  className="absolute right-4 w-8 h-8 rounded-xl bg-gray-200 items-center justify-center"
                >
                  <X size={16} color="#4B5563" />
                </Pressable>
              ) : null}
            </View>

            <AnimatePresence>
              {search.suggestions.length > 0 && (
                <MotiView
                  from={{ opacity: 0, translateY: 10, scale: 0.98 }}
                  animate={{ opacity: 1, translateY: 0, scale: 1 }}
                  exit={{ opacity: 0, translateY: 10, scale: 0.98 }}
                  className="mt-2 bg-white rounded-[30px] border border-gray-100 overflow-hidden max-h-[260px]"
                >
                  <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 6 }}>
                    {search.suggestions.map((place) => (
                      <Pressable
                        key={place.id}
                        onPress={() => search.handleSelectSuggestion(place)}
                        className="flex-row items-center gap-3 rounded-[24px] p-2.5 active:bg-gray-50"
                      >
                        <View className="h-10 w-10 items-center justify-center rounded-2xl bg-gray-100">
                          <MapPin size={18} color="#6B7280" strokeWidth={2.2} />
                        </View>
                        <View className="flex-1 min-w-0">
                          <Text numberOfLines={1} className="text-sm font-bold leading-5 tracking-tight text-[#1A1A1A]">
                            {place.text}
                          </Text>
                          <Text numberOfLines={1} className="text-xs font-medium leading-[17px] text-gray-400">
                            {place.place_name}
                          </Text>
                        </View>
                      </Pressable>
                    ))}
                  </ScrollView>
                </MotiView>
              )}
            </AnimatePresence>
          </View>
        </View>
      </SheetEntrance>

      {/* Bottom drawer */}
      <SheetEntrance
        from={FROM_BELOW}
        className="absolute z-20"
        style={{ ...place(BOTTOM_WIDTH), bottom: isTablet ? insets.bottom + 24 : 0 }}
      >
        <View
          className={`gap-2 p-3 ${isTablet ? "rounded-[32px] bg-white/95" : "rounded-t-[36px] bg-white/90"}`}
          style={{ paddingBottom: isTablet ? 12 : insets.bottom + 8, boxShadow: "0 -10px 40px rgba(0,0,0,0.05)" }}
        >
          {onOpenSaved ? (
            <Pressable
              onPress={onOpenSaved}
              className="flex-row items-center justify-center gap-1.5 px-2 pb-1 active:opacity-60"
            >
              <DottedText
                className="text-[13px] leading-5 font-bold text-lime-600 tracking-tight"
                dotsClassName="border-lime-600"
              >
                Use saved address
              </DottedText>
              <ChevronRight size={14} color="#65A30D" strokeWidth={2.8} />
            </Pressable>
          ) : null}

          {addressCaption ? (
            <Text className="text-[13px] text-center font-bold text-gray-500 tracking-tight uppercase">
              {addressCaption}
            </Text>
          ) : null}

          <View className="flex-row items-center gap-3">
            <View className="w-9 h-9 rounded-xl bg-lime-50 border border-lime-100 items-center justify-center">
              <Navigation size={16} color="#65A30D" />
            </View>
            <View className="flex-1 min-w-0">
              <Text numberOfLines={2} className="font-bold text-[#1A1A1A] text-[13px] leading-4">
                {search.currentAddress || "Loading location..."}
              </Text>
            </View>
          </View>

          <Pressable
            onPress={onConfirm}
            disabled={confirmDisabled || isProcessing}
            className="h-12 rounded-[20px] bg-[#1A1A1A] flex-row items-center justify-center gap-2 active:scale-95"
            style={{
              opacity: confirmDisabled || isProcessing ? 0.5 : 1,
              boxShadow: "0 20px 25px -5px rgba(0,0,0,0.1), 0 8px 10px -6px rgba(0,0,0,0.1)",
            }}
          >
            {isProcessing ? <ActivityIndicator color="#fff" /> : <Check size={16} color="#fff" />}
            <Text className="text-white font-bold text-sm">{confirmText}</Text>
          </Pressable>
        </View>
      </SheetEntrance>
    </View>
  );
}
