import React from "react";
import { Text, View } from "react-native";

interface HighlightLineProps {
  before: string;
  /** Text on the amber pill. */
  highlight?: string;
  after?: string;
  /** Bold black text at the end. */
  quote?: string;
}

const PLAIN = "text-xl text-gray-500 font-medium italic";

/**
 * Subtitle of the editorial pages. Laid out word by word, because React Native cannot round the
 * background of a `Text` nested in another `Text`.
 */
export function HighlightLine({ before, highlight, after, quote }: HighlightLineProps) {
  const words = (text: string | undefined, className: string) =>
    (text?.split(" ") ?? []).map((word, i) => (
      <Text key={`${word}-${i}`} className={className}>
        {word}
      </Text>
    ));

  return (
    <View className="flex-row flex-wrap items-center" style={{ columnGap: 5.5 }}>
      {words(before, PLAIN)}
      {highlight ? (
        <View className="px-2 bg-amber-400 rounded-lg">
          <Text className="text-xl leading-[26px] font-anton text-black">{highlight}</Text>
        </View>
      ) : null}
      {words(after, PLAIN)}
      {words(quote, "text-xl text-black font-bold italic")}
    </View>
  );
}
