import React from "react";
import { StyleSheet, View } from "react-native";
import { Image } from "expo-image";
import { useUIStore } from "@/store/uiStore";

/**
 * Dimmed, blurred backdrop for layers opened over Home (web: `bg-black/50 backdrop-blur-md`).
 * Android 11 cannot blur live content, so this blurs the category photo behind the page instead, once.
 */
export function PhotoBackdrop() {
  const photo = useUIStore((s) => s.homePhoto);
  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: "#141414" }]} pointerEvents="none">
      {photo ? <Image source={{ uri: photo }} blurRadius={18} contentFit="cover" cachePolicy="memory-disk" style={[StyleSheet.absoluteFill, { opacity: 0.24 }]} /> : null}
    </View>
  );
}
