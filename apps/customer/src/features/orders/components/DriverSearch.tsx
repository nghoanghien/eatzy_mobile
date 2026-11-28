// The look, the motion and the timing follow the "Taxi" component of Pin UI,
// https://github.com/shadcn-labs/Pin-UI, Copyright (c) shadcn-labs, MIT License.
import React, { useEffect, useRef, useState } from "react";
import { Animated, AppState, Easing, StyleSheet, Text, View } from "react-native";
import { LoopView } from "@repo/app-ui";
import type { OrderResponse } from "@repo/types";
import { Bike, MapPin, Pressable, haptic, playUiSound } from "@repo/ui";
import { RollText } from "./RollText";

const CARD = "#BEF264";
const INK = "#1A2E05";
const DIM = "#4D7C0F";
const HEIGHT = 228;
/** From one call to the next. */
const CALL = 1200;
/** After these the search goes on without a sound: it may take minutes. */
const HEARD_CALLS = 10;
const WAVE = 420;
/** Between the sides of the card and the dark button: narrow while searching, wide once there is somebody. */
const SIDE = { narrow: 72, wide: 12 };

const spring = (value: Animated.Value, stiffness: number, damping: number, delay = 0) =>
  Animated.spring(value, { toValue: 1, stiffness, damping, delay, useNativeDriver: true });

const rise = (shown: Animated.Value, from: number, scale = 1) => ({
  opacity: shown.interpolate({ inputRange: [0, 0.6], outputRange: [0, 1], extrapolate: "clamp" }),
  transform: [
    { translateY: shown.interpolate({ inputRange: [0, 1], outputRange: [from, 0] }) },
    { scale: shown.interpolate({ inputRange: [0, 1], outputRange: [scale, 1] }) },
  ],
});

const headline = (status: string) =>
  status === "READY" ? "Food is ready" : status === "PREPARING" ? "Being cooked" : "Order placed";

interface DriverSearchProps {
  order: OrderResponse;
  /** On screen: only then it can be heard. */
  isActive: boolean;
  onCancel?: () => void;
  onMessage: () => void;
}

/** Somebody waving for a driver, who then comes along on a bike. */
export function DriverSearch({ order, isActive, onCancel, onMessage }: DriverSearchProps) {
  const { driver } = order;
  const isUnpaid = !driver && order.workflowStatus === "WAITING_PAYMENT";
  const isSearching = !driver && !isUnpaid;

  // ----- The parts come in one after the other -----
  const [card] = useState(() => new Animated.Value(0));
  const [figure] = useState(() => new Animated.Value(0));
  const [button] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const entrance = Animated.parallel([
      spring(card, 220, 24),
      spring(figure, 260, 28, 280),
      spring(button, 260, 28, 340),
    ]);
    entrance.start();
    return () => entrance.stop();
  }, [button, card, figure]);

  // ----- Calling -----
  useEffect(() => {
    if (!isSearching || !isActive) return;
    let calls = 0;
    const timer = setInterval(() => {
      if (AppState.currentState !== "active") return;
      playUiSound("ping");
      if (++calls === HEARD_CALLS) clearInterval(timer);
    }, CALL);
    return () => clearInterval(timer);
  }, [isSearching, isActive]);

  // ----- Found -----
  const [pulse] = useState(() => new Animated.Value(1));
  const [width] = useState(() => new Animated.Value(driver ? 1 : 0));
  const hadDriver = useRef(!!driver);
  useEffect(() => {
    if (!driver || hadDriver.current) return;
    hadDriver.current = true;
    if (isActive) {
      playUiSound("found");
      haptic.success();
    }
    // The button gets wider: a size, which the native driver cannot change
    Animated.spring(width, { toValue: 1, stiffness: 260, damping: 28, useNativeDriver: false }).start();
    const half = { duration: 250, easing: Easing.out(Easing.quad), useNativeDriver: true };
    Animated.sequence([
      Animated.timing(pulse, { ...half, toValue: 1.025 }),
      Animated.timing(pulse, { ...half, toValue: 1 }),
    ]).start();
  }, [driver, isActive, pulse, width]);

  const lines = driver
    ? [driver.name, driver.vehicleType || "On the way", driver.vehicleLicensePlate || "to the store"]
    : isUnpaid
      ? ["We look for", "a driver once", "it is paid"]
      : ["Looking for", "the nearest", "driver"];
  const label = driver ? "Message" : isUnpaid ? "Unpaid" : "Finding";
  const onPress = driver ? onMessage : onCancel;
  const caption = driver ? "your driver is on the way" : onCancel ? "tap to cancel" : "this may take a moment";

  return (
    <Animated.View style={{ transform: [{ scale: pulse }] }}>
      <Animated.View style={[styles.card, rise(card, 16, 0.94)]}>
        {/* Status */}
        <View className="flex-row items-center gap-3">
          <View className="h-5 w-5 items-center justify-center">
            {isSearching ? (
              <LoopView
                from={{ opacity: 0.55, scale: 1 }}
                to={{ opacity: 0, scale: 2.1 }}
                duration={CALL}
                easing={Easing.out(Easing.quad)}
                style={StyleSheet.absoluteFill}
              >
                <View className="flex-1 rounded-full border-2" style={{ borderColor: INK }} />
              </LoopView>
            ) : null}
            <MapPin size={20} color={INK} fill={INK} strokeWidth={2} />
            <View className="absolute rounded-full" style={styles.pinHole} />
          </View>
          <RollText
            text={driver ? "Driver found" : isUnpaid ? "Waiting for payment" : headline(order.orderStatus)}
            height={24}
            delay={150}
            className="text-[17px] font-semibold"
            style={{ color: DIM }}
          />
        </View>

        {/* What is going on */}
        <View className="mt-2" style={{ marginRight: 104 }}>
          {lines.map((line, i) => (
            <RollLine key={i} text={line} order={i} />
          ))}
        </View>

        {/* Who is waiting, or coming */}
        <Animated.View pointerEvents="none" style={[styles.figure, rise(figure, 28)]}>
          {driver ? <Rider /> : <Waver isWaving={isSearching} />}
        </Animated.View>

        {/* Button */}
        <Animated.View style={[styles.button, rise(button, 36, 0.94)]}>
          <Animated.View
            style={{
              flex: 1,
              marginHorizontal: width.interpolate({ inputRange: [0, 1], outputRange: [SIDE.narrow, SIDE.wide] }),
            }}
          >
            {isSearching ? <Drops /> : null}
            <Pressable
              onPress={onPress}
              disabled={!onPress}
              sound="tap"
              accessibilityRole="button"
              accessibilityLabel={driver ? "Message the driver" : onCancel ? "Cancel the order" : label}
              className="flex-1 items-center justify-center active:scale-[0.96]"
              style={styles.face}
            >
              <RollText
                text={label}
                height={38}
                delay={500}
                className="text-[29px] font-semibold"
                style={{ color: CARD, letterSpacing: -0.9 }}
              />
              <Text className="text-xs font-medium" style={{ color: "rgba(190,242,100,0.6)" }}>
                {caption}
              </Text>
            </Pressable>
          </Animated.View>
        </Animated.View>
      </Animated.View>
    </Animated.View>
  );
}

/** One line of the big text: the old one goes up and out, the new one comes from below. */
function RollLine({ text, order }: { text: string; order: number }) {
  const [shown, setShown] = useState(text);
  const [y] = useState(() => new Animated.Value(1));
  const isFirst = useRef(true);
  useEffect(() => {
    if (text !== shown) {
      const exit = Animated.timing(y, {
        toValue: -1,
        duration: 160,
        delay: order * 40,
        easing: Easing.bezier(0.4, 0, 1, 1),
        useNativeDriver: true,
      });
      exit.start(({ finished }) => finished && setShown(text));
      return () => exit.stop();
    }
    y.setValue(1);
    const entrance = Animated.spring(y, {
      toValue: 0,
      stiffness: 420,
      damping: 32,
      delay: (isFirst.current ? 200 : 0) + order * 65,
      useNativeDriver: true,
    });
    isFirst.current = false;
    entrance.start();
    return () => entrance.stop();
  }, [text, shown, order, y]);
  return (
    <Animated.Text
      numberOfLines={1}
      className="text-[21px] font-semibold"
      style={{
        color: INK,
        lineHeight: 25,
        letterSpacing: -0.2,
        opacity: y.interpolate({ inputRange: [-1, 0, 1], outputRange: [0, 1, 0] }),
        transform: [{ translateY: y.interpolate({ inputRange: [-1, 1], outputRange: [-14, 14] }) }],
      }}
    >
      {shown}
    </Animated.Text>
  );
}

/** Stands at the kerb with an arm in the air. */
function Waver({ isWaving }: { isWaving: boolean }) {
  const arm = <View style={[styles.limb, { height: 46 }]} />;
  return (
    <View style={{ width: 76, height: 118 }}>
      <View className="absolute rounded-full" style={[styles.ink, { left: 26, top: 14, width: 24, height: 24 }]} />
      <View className="absolute" style={[styles.ink, { left: 22, top: 42, width: 32, height: 46, borderRadius: 13 }]} />
      <View style={[styles.limb, styles.leg, { left: 24 }]} />
      <View style={[styles.limb, styles.leg, { left: 40 }]} />
      <View style={[styles.limb, { position: "absolute", left: 13, top: 45, height: 38 }]} />
      <View style={styles.shoulder}>
        {isWaving ? (
          <LoopView
            from={{ rotate: 10 }}
            to={{ rotate: 48 }}
            duration={WAVE}
            easing={Easing.inOut(Easing.ease)}
            reverse
            style={styles.arm}
          >
            {arm}
          </LoopView>
        ) : (
          <View style={[styles.arm, { transform: [{ rotate: "168deg" }] }]}>{arm}</View>
        )}
      </View>
    </View>
  );
}

function Rider() {
  const [x] = useState(() => new Animated.Value(0));
  useEffect(() => {
    spring(x, 120, 16).start();
  }, [x]);
  return (
    <Animated.View
      style={{ transform: [{ translateX: x.interpolate({ inputRange: [0, 1], outputRange: [140, 0] }) }] }}
    >
      <LoopView
        from={{ translateY: 0 }}
        to={{ translateY: -4 }}
        duration={400}
        easing={Easing.inOut(Easing.ease)}
        reverse
      >
        <Bike size={84} color={INK} strokeWidth={2.2} />
      </LoopView>
    </Animated.View>
  );
}

/** They run along the top of the button, half in it. */
const DROPS = [36, 28, 32, 24, 20];
function Drops() {
  return (
    <View pointerEvents="none" className="absolute inset-x-0 top-0 items-center">
      {DROPS.map((size, i) => {
        const way = i % 2 === 0 ? 1 : -1;
        return (
          <LoopView
            key={size}
            from={{ translateX: -56 * way, translateY: 5 }}
            to={{ translateX: 56 * way, translateY: -5 }}
            duration={2000 + i * 350}
            delay={i * 180}
            easing={Easing.inOut(Easing.ease)}
            reverse
            style={{ position: "absolute", top: -size * 0.28 }}
          >
            <View className="rounded-full" style={[styles.ink, { width: size, height: size }]} />
          </LoopView>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    height: HEIGHT,
    borderRadius: 44,
    paddingHorizontal: 24,
    paddingTop: 20,
    backgroundColor: CARD,
    overflow: "hidden",
    boxShadow: "0 10px 30px rgba(77,124,15,0.18)",
  },
  ink: { backgroundColor: INK },
  pinHole: { width: 6, height: 6, top: 5, backgroundColor: CARD },
  figure: { position: "absolute", top: 14, right: 22 },
  button: { position: "absolute", left: 0, right: 0, bottom: 10, height: 80 },
  face: { backgroundColor: INK, borderRadius: 34 },
  limb: { width: 11, borderRadius: 6, backgroundColor: INK },
  leg: { position: "absolute", top: 74, height: 44, width: 13 },
  shoulder: { position: "absolute", left: 47, top: 6, width: 11, height: 46 },
  arm: { width: 11, height: 46, transformOrigin: "50% 90%" },
});
