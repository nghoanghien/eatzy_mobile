import React, { useLayoutEffect, useState, type ReactNode } from "react";
import { View } from "react-native";
import { useOverlayClosing, useOverlayName, useOverlayRest } from "@repo/ui";
import { BackdropBlur, Morph, type MorphBox } from "@repo/app-ui";

/** The opening swings a little past its end, and the background has to reach that far. */
const SWING = 32;

interface MorphPanelProps {
  /** Where the button is, and how round. */
  button: MorphBox;
  /** What the button looks like. */
  buttonFace: ReactNode;
  /** Where the panel is, as high as what is in it, or from its height on where it starts. */
  left: number;
  top: number | ((height: number) => number);
  width: number;
  maxHeight?: number;
  radius: number;
  /** The button itself is hidden: from when this can stand in for it until it is a button again. */
  isButtonAway: boolean;
  setButtonAway: (isAway: boolean) => void;
  /** Instead of the glass. */
  back?: ReactNode;
  children: ReactNode;
}

/**
 * A button that grows into the glass panel it opens (web: a shared `layoutId`). For an overlay of the kind `panel`, and
 * only where `HAS_MORPH` is true.
 */
export function MorphPanel({
  button,
  buttonFace,
  left,
  top: place,
  width,
  maxHeight,
  radius,
  isButtonAway,
  setButtonAway,
  back = <MorphGlass />,
  children,
}: MorphPanelProps) {
  const isClosing = useOverlayClosing();
  const onOverlayRest = useOverlayRest();
  const [height, setHeight] = useState(0);
  const top = typeof place === "number" ? place : place(height);
  const [buttonLeft, buttonTop, buttonWidth, buttonHeight] = button;
  // Opened for the first time, it is not measured yet and draws nothing
  const isStandIn = height > 0 && !isClosing;
  useLayoutEffect(() => {
    if (isStandIn) setButtonAway(true);
  }, [isStandIn, setButtonAway]);
  const backLeft = Math.min(left, buttonLeft) - SWING;
  const backTop = Math.min(top, buttonTop) - SWING;

  return (
    <Morph
      name={useOverlayName()}
      isOpen={!isClosing}
      isShown={isButtonAway}
      closedBox={button}
      openBox={[left, top, width, height, radius]}
      onRest={(isOpen) => {
        if (!isOpen) setButtonAway(false);
        onOverlayRest?.(isOpen);
      }}
    >
      <View
        collapsable={false}
        pointerEvents="none"
        className="absolute"
        style={{
          left: backLeft,
          top: backTop,
          width: Math.max(left + width, buttonLeft + buttonWidth) + SWING - backLeft,
          height: Math.max(top + height, buttonTop + buttonHeight) + SWING - backTop,
        }}
      >
        {back}
      </View>
      <View
        collapsable={false}
        className="absolute"
        style={{ left, top, width, maxHeight }}
        onLayout={({ nativeEvent: { layout } }) =>
          // Its height is rounded by where it starts, and that may follow from its height: taking over every pixel moved
          // it to and fro without end, out of sight, and left no time for the page
          setHeight((before) => (Math.abs(before - layout.height) <= 1 ? before : layout.height))
        }
      >
        {children}
      </View>
      <View
        collapsable={false}
        pointerEvents="none"
        className="absolute"
        style={{ left: buttonLeft, top: buttonTop, width: buttonWidth, height: buttonHeight }}
      >
        {buttonFace}
      </View>
    </Morph>
  );
}

/** The blurred page, which the backdrop has darkened as well (web: `backdrop-blur-xl` above the dark backdrop). */
export function MorphGlass() {
  return (
    <>
      <BackdropBlur radius={24} fallbackColor="rgba(38,38,38,0.96)" />
      <View className="absolute inset-0 bg-black/60" />
    </>
  );
}
