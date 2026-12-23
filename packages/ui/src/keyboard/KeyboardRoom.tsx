import React, { createContext, useContext, useState, type ComponentType, type ReactNode } from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import Animated, { useAnimatedStyle } from "react-native-reanimated";
import { useKeyboardInset } from "./useKeyboardInset";

export interface NativeKeyboardRoomProps {
  /** Kept free below the field of a form, in dp. Not `margin`: that one is a style, for React Native. */
  spaceBelow?: number;
  /** Its child with the field has gone up by that much, and stands still. */
  onLift?: (e: { nativeEvent: { lift: number } }) => void;
  style?: StyleProp<ViewStyle>;
  pointerEvents?: "box-none";
  children?: ReactNode;
}

let NativeRoom: ComponentType<NativeKeyboardRoomProps> | null = null;

/** An app with the native view calls it once at the start. Without it the room gets smaller by the keyboard instead. */
export function configureKeyboardRoom(room: ComponentType<NativeKeyboardRoomProps> | null) {
  NativeRoom = room;
}

export const hasKeyboardRoom = () => NativeRoom !== null;

const LiftContext = createContext(0);

interface KeyboardRoomProps {
  /** Kept free below the field of a form. */
  margin?: number;
  /** What the phone or the page already keeps free below it. */
  below?: number;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}

/**
 * Keeps the field in use above the keyboard, without a render or a layout on the way.
 *
 * Around a list with fields in it, the list scrolls to the field. Around a list and a `KeyboardLift` with the field, that
 * goes up with the keyboard and the list goes along.
 */
export function KeyboardRoom({ margin, below = 0, style = styles.fill, children }: KeyboardRoomProps) {
  const [lift, setLift] = useState(0);
  if (!NativeRoom)
    return (
      <ShrinkingRoom below={below} style={style}>
        {children}
      </ShrinkingRoom>
    );
  return (
    <LiftContext.Provider value={lift}>
      <NativeRoom
        spaceBelow={margin}
        pointerEvents="box-none"
        style={style}
        onLift={(e) => setLift(e.nativeEvent.lift)}
      >
        {children}
      </NativeRoom>
    </LiftContext.Provider>
  );
}

/** Goes up with the keyboard: right inside of a `KeyboardRoom`, with the field in it. */
export function KeyboardLift({ style, children }: { style?: StyleProp<ViewStyle>; children: ReactNode }) {
  const lift = useContext(LiftContext);
  return (
    // The native view has moved it there already. This only tells React where it can be touched
    <View collapsable={false} pointerEvents="box-none" style={[style, { transform: [{ translateY: -lift }] }]}>
      {children}
    </View>
  );
}

function ShrinkingRoom({
  below,
  style,
  children,
}: {
  below: number;
  style: StyleProp<ViewStyle>;
  children: ReactNode;
}) {
  const { height } = useKeyboardInset();
  // The height is negative while the keyboard is open
  const room = useAnimatedStyle(() => ({ marginBottom: Math.max(0, -height.value - below) }));
  return <Animated.View style={[style, room]}>{children}</Animated.View>;
}

const styles = StyleSheet.create({ fill: { flex: 1 } });
