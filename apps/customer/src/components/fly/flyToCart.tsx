import React, { useEffect, useRef, type RefObject } from "react";
import { StyleSheet, View } from "react-native";
import { Image } from "expo-image";
import Animated, { Easing, runOnJS, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { create } from "zustand";

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface Ghost {
  id: number;
  start: Rect;
  end: Rect;
  imageUrl?: string;
}

interface FlyState {
  ghosts: Ghost[];
  push: (g: Ghost) => void;
  remove: (id: number) => void;
}

const useFlyStore = create<FlyState>((set) => ({
  ghosts: [],
  push: (g) => set((s) => ({ ghosts: [...s.ghosts, g] })),
  remove: (id) => set((s) => ({ ghosts: s.ghosts.filter((x) => x.id !== id) })),
}));

// ----- target registry (web used document.getElementById("local-cart-fab" | "header-cart-button")) -----
const targets = new Map<string, RefObject<View | null>>();

/** Attach the returned ref to a view the "fly to cart" animation can land on. */
export function useFlyTarget(id: string) {
  const ref = useRef<View>(null);
  useEffect(() => {
    targets.set(id, ref);
    return () => {
      if (targets.get(id) === ref) targets.delete(id);
    };
  }, [id]);
  return ref;
}

const measure = (ref?: RefObject<View | null>) =>
  new Promise<Rect | null>((resolve) => {
    const node = ref?.current;
    if (!node) return resolve(null);
    node.measureInWindow((x, y, width, height) => (width || height ? resolve({ x, y, width, height }) : resolve(null)));
  });

/** Measure any view's window rect (use for the animation start). */
export const measureView = measure;

let nextId = 1;

/**
 * Fly a thumbnail from `start` to the first available registered target
 * (floating restaurant cart, then the header cart button).
 */
export async function flyToCart(opts: { start: Rect; imageUrl?: string; targetIds?: string[] }) {
  const ids = opts.targetIds ?? ["local-cart-fab", "header-cart-button"];
  for (const id of ids) {
    const end = await measure(targets.get(id));
    if (end) {
      useFlyStore.getState().push({ id: nextId++, start: opts.start, end, imageUrl: opts.imageUrl });
      return;
    }
  }
}

const SIZE = 56;

function GhostView({ ghost }: { ghost: Ghost }) {
  const remove = useFlyStore((s) => s.remove);
  const p = useSharedValue(0);

  useEffect(() => {
    p.value = withTiming(1, { duration: 750, easing: Easing.inOut(Easing.cubic) }, (finished) => {
      if (finished) runOnJS(remove)(ghost.id);
    });
  }, [ghost.id, p, remove]);

  const sx = ghost.start.x + ghost.start.width / 2 - SIZE / 2;
  const sy = ghost.start.y + ghost.start.height / 2 - SIZE / 2;
  const ex = ghost.end.x + ghost.end.width / 2 - SIZE / 2;
  const ey = ghost.end.y + ghost.end.height / 2 - SIZE / 2;

  const style = useAnimatedStyle(() => {
    const t = p.value;
    // Parabolic arc: straight line + a bump that peaks halfway
    const arc = -90 * Math.sin(Math.PI * t);
    return {
      opacity: t > 0.88 ? 1 - (t - 0.88) / 0.12 : 1,
      transform: [
        { translateX: sx + (ex - sx) * t },
        { translateY: sy + (ey - sy) * t + arc },
        { scale: 1 - 0.72 * t },
      ],
    };
  });

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        { position: "absolute", left: 0, top: 0, width: SIZE, height: SIZE, borderRadius: 18, overflow: "hidden", backgroundColor: "#fff", borderWidth: 2, borderColor: "#fff", boxShadow: "0 6px 16px rgba(0,0,0,0.25)" },
        style,
      ]}
    >
      <Image source={ghost.imageUrl ? { uri: ghost.imageUrl } : undefined} style={{ width: "100%", height: "100%" }} contentFit="cover" />
    </Animated.View>
  );
}

/** Mount once near the root (above navigation) — renders the flying thumbnails. */
export function FlyToCartLayer() {
  const ghosts = useFlyStore((s) => s.ghosts);
  if (ghosts.length === 0) return null;
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { zIndex: 99998 }]}>
      {ghosts.map((g) => (
        <GhostView key={g.id} ghost={g} />
      ))}
    </View>
  );
}
