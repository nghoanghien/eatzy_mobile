import React, { memo, useState } from "react";
import { ScrollView, Text, View, useWindowDimensions } from "react-native";
import { List as ListIcon } from "lucide-react-native";
import type { RestaurantCategory } from "@repo/types";
import {
  MotiView,
  Overlay,
  OverlayBackdrop,
  OverlayPanel,
  Pressable,
  useOverlayClosing,
  useOverlayRest,
  useOverlayName,
  useOverlayState,
} from "@repo/ui";
import { BackdropBlur, HAS_MORPH, Morph, type MorphBox, useIdleReady, useIsTablet } from "@repo/app-ui";
import { useMobileBackHandler } from "@/hooks/useMobileBackHandler";

const PANEL_RIGHT = 24;
/** Between the chip and the edge of the screen, and how wide the panel is. */
const useSize = () => (useIsTablet() ? { chipRight: 24, panelWidth: 340 } : { chipRight: 12, panelWidth: 280 });
/** The opening swings a little past its end, and the background has to reach that far. */
const SWING = 32;

function Chip() {
  return (
    <View className="flex-row items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10">
      <ListIcon size={16} color="#fff" />
      <Text className="text-white text-xs font-medium">All categories</Text>
    </View>
  );
}

interface PanelProps {
  categories: RestaurantCategory[];
  activeIndex: number;
  onPick: (index: number) => void;
  maxHeight: number;
}

const Panel = memo(function Panel({ categories, activeIndex, onPick, maxHeight }: PanelProps) {
  return (
    <>
      <View className="p-4 border-b border-white/10 flex-row items-center gap-2">
        <ListIcon size={20} color="rgba(255,255,255,0.9)" />
        <Text className="text-sm font-semibold text-white/90">Categories</Text>
      </View>
      <ScrollView style={{ maxHeight }} contentContainerStyle={{ padding: 8 }}>
        {categories.map((c, idx) => (
          <Pressable
            key={c.id}
            sound="tap"
            onPress={() => onPick(idx)}
            className={`px-4 py-3 flex-row items-center justify-between active:bg-white/10 ${idx > 0 ? "border-t border-white/10" : ""}`}
          >
            <Text className="text-base font-medium text-white">{c.name}</Text>
            {idx === activeIndex && (
              <View className="px-2 py-0.5 rounded-full bg-white/10 border border-white/20">
                <Text className="text-xs text-white">Active</Text>
              </View>
            )}
          </Pressable>
        ))}
      </ScrollView>
    </>
  );
});

/** The blurred page, which the backdrop has darkened as well (web: `backdrop-blur-xl` above the 60% black). */
function PanelBackground() {
  return (
    <>
      <BackdropBlur radius={24} fallbackColor="rgba(38,38,38,0.96)" />
      <View className="absolute inset-0 bg-black/60" />
    </>
  );
}

interface MorphingPanelProps extends PanelProps {
  chip: { width: number; height: number };
  chipTop: number;
  panelTop: number;
  onClosed: () => void;
}

/** The chip itself, growing into the panel (web: shared `layoutId="all-categories"`). */
function MorphingPanel({ chip, chipTop, panelTop, onClosed, ...panel }: MorphingPanelProps) {
  const { width } = useWindowDimensions();
  const { chipRight, panelWidth } = useSize();
  const isClosing = useOverlayClosing();
  const onOverlayRest = useOverlayRest();
  const [height, setHeight] = useState(0);
  const chipLeft = width - chipRight - chip.width;
  const panelLeft = width - PANEL_RIGHT - panelWidth;
  const chipBox: MorphBox = [chipLeft, chipTop, chip.width, chip.height, 12];
  const panelBox: MorphBox = [panelLeft, panelTop, panelWidth, height, 16];

  return (
    <Morph
      name={useOverlayName()}
      isOpen={!isClosing}
      closedBox={chipBox}
      openBox={panelBox}
      onRest={(isOpen) => {
        if (!isOpen) onClosed();
        onOverlayRest?.(isOpen);
      }}
    >
      <View
        collapsable={false}
        pointerEvents="none"
        className="absolute"
        style={{
          left: panelLeft - SWING,
          top: Math.min(chipTop, panelTop) - SWING,
          right: 0,
          height: Math.abs(panelTop - chipTop) + height + 2 * SWING,
        }}
      >
        <PanelBackground />
      </View>
      <View
        collapsable={false}
        className="absolute"
        style={{ left: panelLeft, top: panelTop, width: panelWidth }}
        onLayout={(e) => setHeight(e.nativeEvent.layout.height)}
      >
        <Panel {...panel} />
      </View>
      <View
        collapsable={false}
        pointerEvents="none"
        className="absolute"
        style={{ left: chipLeft, top: chipTop, width: chip.width, height: chip.height }}
      >
        <Chip />
      </View>
    </Morph>
  );
}

interface AllCategoriesProps {
  categories: RestaurantCategory[];
  activeIndex: number;
  onSelect: (index: number) => void;
  /** Where the two of them are on the screen. */
  chipTop: number;
  panelTop: number;
}

/** The "All categories" chip and the list it opens into. */
export const AllCategories = memo(function AllCategories({
  categories,
  activeIndex,
  onSelect,
  chipTop,
  panelTop,
}: AllCategoriesProps) {
  const { height: screenHeight } = useWindowDimensions();
  const { chipRight, panelWidth } = useSize();
  const [chip, setChip] = useState({ width: 0, height: 0 });
  const { name: name, isOpen: isOpen, setIsOpen: setIsOpen } = useOverlayState();
  /** The chip is away for as long as the panel is anything but the chip. */
  const [isAway, setIsAway] = useState(false);
  const isPrepared = useIdleReady(1500, categories.length > 0);
  useMobileBackHandler(isOpen, () => setIsOpen(false));

  const open = () => {
    setIsAway(HAS_MORPH);
    setIsOpen(true);
  };
  const close = () => setIsOpen(false);
  const panel: PanelProps = {
    categories,
    activeIndex,
    maxHeight: screenHeight - panelTop - 110,
    onPick: (index) => {
      close();
      // Once the panel is on its way: another category means another list of restaurants to build
      requestAnimationFrame(() => onSelect(index));
    },
  };

  return (
    <>
      <MotiView
        from={{ opacity: 0, translateY: 80 }}
        animate={{ opacity: 1, translateY: 0 }}
        transition={{ type: "timing", duration: 600 }}
        className="absolute z-30"
        style={{ top: chipTop, right: chipRight }}
      >
        <View style={{ opacity: isAway ? 0 : 1 }}>
          <Pressable
            onPress={open}
            onLayout={(e) => {
              const { width, height } = e.nativeEvent.layout;
              setChip({ width, height });
            }}
            className="active:scale-[0.97]"
          >
            <Chip />
            <View pointerEvents="none" className="absolute inset-0 rounded-xl border border-white/20" />
          </Pressable>
        </View>
      </MotiView>

      <Overlay visible={isOpen} name={name} keepMounted={isPrepared} animationType="panel" onRequestClose={close}>
        <OverlayBackdrop className="bg-black/60" onPress={close} />
        {HAS_MORPH ? (
          <View className="absolute inset-0" pointerEvents="box-none" style={{ opacity: isAway ? 1 : 0 }}>
            <MorphingPanel
              {...panel}
              chip={chip}
              chipTop={chipTop}
              panelTop={panelTop}
              onClosed={() => setIsAway(false)}
            />
          </View>
        ) : (
          <OverlayPanel
            from="right"
            fadeFrom={0}
            className="absolute right-6 rounded-2xl border border-white/20 overflow-hidden"
            style={{ top: panelTop, width: panelWidth }}
          >
            <View pointerEvents="none" className="absolute inset-0">
              <PanelBackground />
            </View>
            <Panel {...panel} />
          </OverlayPanel>
        )}
      </Overlay>
    </>
  );
});
