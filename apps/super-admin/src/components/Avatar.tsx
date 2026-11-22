import React from "react";
import { Text, View } from "react-native";
import { ImageWithFallback } from "@repo/ui";

/** Quiet colours, the same one for the same name each time. */
const TONES = [
  ["#ECFCCB", "#4D7C0F"],
  ["#DBEAFE", "#1D4ED8"],
  ["#FEF3C7", "#B45309"],
  ["#EDE9FE", "#6D28D9"],
  ["#FFE4E6", "#BE123C"],
  ["#CCFBF1", "#0F766E"],
] as const;

/** Background and text. */
export const toneOf = (name: string) => TONES[[...name].reduce((sum, c) => sum + c.charCodeAt(0), 0) % TONES.length]!;

export const initialsOf = (name: string) => {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const last = words[words.length - 1]?.[0] ?? "?";
  return (words.length > 1 ? `${words[0]![0]}${last}` : last).toUpperCase();
};

interface AvatarProps {
  name?: string | null;
  uri?: string | null;
  size?: number;
  radius?: number;
}

/** The picture, or the initials of who has none. */
export const Avatar = React.memo(function Avatar({ name, uri, size = 52, radius = 20 }: AvatarProps) {
  const text = name || "?";
  const [back, front] = toneOf(text);
  return (
    <View
      className="items-center justify-center overflow-hidden"
      style={{ width: size, height: size, borderRadius: radius, backgroundColor: back }}
    >
      {uri ? (
        <ImageWithFallback source={uri} placeholderMode="icon" containerClassName="w-full h-full" />
      ) : (
        <Text className="font-black" style={{ color: front, fontSize: size * 0.34 }}>
          {initialsOf(text)}
        </Text>
      )}
    </View>
  );
});
