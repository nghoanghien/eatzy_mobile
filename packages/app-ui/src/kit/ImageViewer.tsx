import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Image } from "expo-image";
import { Overlay, Pressable, X } from "@repo/ui";

const MOST = 5;

interface ImageViewerProps {
  image: { uri: string; label: string } | null;
  onClose: () => void;
}

/** A document over the whole screen. Two fingers or a double tap make it larger. */
export function ImageViewer({ image, onClose }: ImageViewerProps) {
  const insets = useSafeAreaInsets();
  return (
    <Overlay visible={!!image} onRequestClose={onClose}>
      {image ? (
        <View className="flex-1 bg-black" style={{ paddingTop: insets.top, paddingBottom: insets.bottom }}>
          <View className="z-10 flex-row items-center gap-3 px-4 py-3">
            <Text numberOfLines={1} className="flex-1 text-base font-bold text-white">
              {image.label}
            </Text>
            <Pressable
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel="Close photo"
              className="h-11 w-11 items-center justify-center rounded-2xl bg-white/15 active:scale-95"
            >
              <X size={20} color="#FFFFFF" />
            </Pressable>
          </View>
          <Zoomable uri={image.uri} />
        </View>
      ) : null}
    </Overlay>
  );
}

function Zoomable({ uri }: { uri: string }) {
  const scale = useSharedValue(1);
  const start = useSharedValue(1);
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const from = useSharedValue({ x: 0, y: 0 });

  const reset = () => {
    "worklet";
    scale.value = withTiming(1);
    x.value = withTiming(0);
    y.value = withTiming(0);
  };
  const pinch = Gesture.Pinch()
    .onStart(() => {
      start.value = scale.value;
    })
    .onUpdate((e) => {
      scale.value = Math.min(MOST, Math.max(0.8, start.value * e.scale));
    })
    .onEnd(() => {
      if (scale.value <= 1) reset();
    });
  const pan = Gesture.Pan()
    .onStart(() => {
      from.value = { x: x.value, y: y.value };
    })
    .onUpdate((e) => {
      if (scale.value <= 1) return;
      x.value = from.value.x + e.translationX;
      y.value = from.value.y + e.translationY;
    });
  const doubleTap = Gesture.Tap()
    .numberOfTaps(2)
    .onEnd(() => {
      if (scale.value > 1) reset();
      else scale.value = withTiming(2.5);
    });

  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: x.value }, { translateY: y.value }, { scale: scale.value }],
  }));
  return (
    <GestureDetector gesture={Gesture.Simultaneous(pinch, pan, doubleTap)}>
      <Animated.View style={[styles.fill, style]}>
        <Image source={uri} contentFit="contain" transition={150} style={styles.fill} />
      </Animated.View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({ fill: { flex: 1 } });
