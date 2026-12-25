import React from "react";
import { Easing, Image, StyleSheet, View } from "react-native";
import { LoopView } from "./LoopView";
// Conic gradient ring with its glow, as an alpha mask of 72dp around a ring of 56dp (React Native has no conic gradients)
import ring from "../../../assets/images/spinner-ring.png";

const SIZE = 56;
const CANVAS = 72;
/** Tailwind `animate-pulse` */
const PULSE = { duration: 1000, easing: Easing.bezier(0.4, 0, 0.6, 1), reverse: true };

/** `LoadingSpinner` of the web: a two-tailed ring around a white disc, with a pulsing dot at either end. */
export function ProcessingRing({ color }: { color: string }) {
  return (
    <LoopView from={{ rotate: 0 }} to={{ rotate: 360 }} duration={1000} style={styles.box}>
      <View style={styles.disc} />
      <Image source={ring} style={styles.ring} tintColor={color} fadeDuration={0} />
      <LoopView {...PULSE} from={{ opacity: 1 }} to={{ opacity: 0.5 }} style={styles.topDot}>
        <View style={[styles.fill, { backgroundColor: color }]} />
      </LoopView>
      <LoopView {...PULSE} from={{ opacity: 0.6 }} to={{ opacity: 0.5 }} delay={750} style={styles.bottomDot}>
        <View style={[styles.fill, { backgroundColor: color }]} />
      </LoopView>
    </LoopView>
  );
}

const styles = StyleSheet.create({
  box: { width: SIZE, height: SIZE },
  disc: { position: "absolute", top: 6, left: 6, right: 6, bottom: 6, borderRadius: SIZE, backgroundColor: "#FFFFFF" },
  ring: {
    position: "absolute",
    top: (SIZE - CANVAS) / 2,
    left: (SIZE - CANVAS) / 2,
    width: CANVAS,
    height: CANVAS,
  },
  topDot: { position: "absolute", top: 2, left: SIZE / 2 - 4, width: 8, height: 8 },
  bottomDot: { position: "absolute", bottom: 2, left: SIZE / 2 - 3, width: 6, height: 6 },
  fill: { flex: 1, borderRadius: 4 },
});
