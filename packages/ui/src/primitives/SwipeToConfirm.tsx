import React, { useRef, useState } from "react";
import { View, Text, Animated, PanResponder, LayoutChangeEvent } from "react-native";
import { cn } from "../tailwind";
import { haptic } from "../utils/haptics";
import { playUiSound } from "../utils/uiSound";
import { calculateThresholdCrossing } from "../utils/swipeUtils";

export { calculateThresholdCrossing };

export interface SwipeToConfirmProps {
  onComplete?: () => void;
  text?: string;
  disabled?: boolean;
  isLoading?: boolean;
  type?: "primary" | "success" | "warning" | "danger";
  className?: string;
}

export const SwipeToConfirm: React.FC<SwipeToConfirmProps> = ({
  onComplete,
  text = "Quẹt để xác nhận",
  disabled = false,
  isLoading = false,
  type = "primary",
  className,
}) => {
  const [containerWidth, setContainerWidth] = useState(280);
  const knobWidth = 48;
  const maxDrag = Math.max(0, containerWidth - knobWidth - 8);
  const threshold = maxDrag * 0.85;
  const pan = useRef(new Animated.Value(0)).current;
  const hasCrossedThresholdRef = useRef(false);

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => !disabled && !isLoading,
      onPanResponderMove: (_, gestureState) => {
        if (disabled || isLoading) return;
        const newX = Math.max(0, Math.min(gestureState.dx, maxDrag));
        pan.setValue(newX);

        // Haptic: Light vibration ONCE upon crossing the 85% confirmation threshold
        const { shouldTrigger, nowCrossed } = calculateThresholdCrossing(
          gestureState.dx,
          threshold,
          hasCrossedThresholdRef.current
        );
        hasCrossedThresholdRef.current = nowCrossed;
        if (shouldTrigger) {
          haptic.light();
        }
      },
      onPanResponderRelease: (_, gestureState) => {
        if (disabled || isLoading) return;
        if (gestureState.dx >= threshold) {
          hasCrossedThresholdRef.current = false;
          // Haptic: Success vibration upon completing swipe action
          haptic.success();
          playUiSound("confirmed");
          Animated.timing(pan, {
            toValue: maxDrag,
            duration: 150,
            useNativeDriver: false,
          }).start(() => {
            onComplete?.();
            setTimeout(() => {
              Animated.spring(pan, {
                toValue: 0,
                useNativeDriver: false,
              }).start();
            }, 800);
          });
        } else {
          // Haptic: Light reset vibration if user crossed threshold then retreated
          if (hasCrossedThresholdRef.current) {
            haptic.light();
          }
          hasCrossedThresholdRef.current = false;
          Animated.spring(pan, {
            toValue: 0,
            useNativeDriver: false,
          }).start();
        }
      },
    })
  ).current;

  const onLayout = (e: LayoutChangeEvent) => {
    setContainerWidth(e.nativeEvent.layout.width);
  };

  const getThemeColor = () => {
    switch (type) {
      case "danger":
        return "#EF4444";
      case "warning":
        return "#F59E0B";
      case "primary":
      case "success":
      default:
        return "#84CC16";
    }
  };

  const activeColor = getThemeColor();

  return (
    <View
      onLayout={onLayout}
      className={cn(
        "h-14 rounded-full bg-dark-card border border-dark-border justify-center px-1 overflow-hidden relative",
        disabled && "opacity-50",
        className
      )}
    >
      <Animated.View
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          bottom: 0,
          width: Animated.add(pan, new Animated.Value(knobWidth)),
          backgroundColor: activeColor,
          opacity: 0.25,
          borderRadius: 9999,
        }}
      />

      <View className="absolute inset-0 items-center justify-center pointer-events-none">
        <Text className="text-white/80 font-semibold text-sm tracking-wide">
          {isLoading ? "Đang xử lý..." : text}
        </Text>
      </View>

      <Animated.View
        {...panResponder.panHandlers}
        style={{
          transform: [{ translateX: pan }],
          width: knobWidth,
          height: knobWidth,
          borderRadius: knobWidth / 2,
          backgroundColor: activeColor,
          alignItems: "center",
          justifyContent: "center",
          shadowColor: activeColor,
          shadowOpacity: 0.5,
          shadowRadius: 8,
          elevation: 5,
        }}
      >
        <Text className="text-black font-extrabold text-lg">»</Text>
      </Animated.View>
    </View>
  );
};

export default SwipeToConfirm;
