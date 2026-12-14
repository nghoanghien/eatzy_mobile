import React from "react";
import { Easing, View } from "react-native";
import { LoopView, useIsTablet } from "@repo/app-ui";

const EASE = Easing.inOut(Easing.ease);
/** Ruler marks: 1.5px wide, 4px apart. */
const MARKS = Array.from({ length: 220 }, (_, i) => (i % 20 === 0 ? 30 : i % 10 === 0 ? 20 : 12));

export default function CategoryScrollerShimmer() {
  const isTablet = useIsTablet();
  const height = isTablet ? 240 : 160;
  const scale = isTablet ? 1.9 : 1;
  return (
    <View className="relative w-full overflow-hidden" style={{ height }}>
      <View
        className="absolute pb-12 left-0 right-0 flex-row items-end justify-center z-20"
        style={{ bottom: isTablet ? 40 : 8 }}
      >
        <View className="flex-row items-end" style={{ gap: isTablet ? 60 : 40 }}>
          {[1, 2, 3, 4, 5].map((i) => {
            const isCenter = i === 3;
            return (
              <View key={i} className="items-center" style={{ opacity: isCenter ? 1 : 0.6 }}>
                <LoopView
                  from={{ opacity: 0.6 }}
                  to={{ opacity: 1 }}
                  duration={600}
                  delay={i * 100}
                  easing={EASE}
                  reverse
                >
                  <View
                    className="bg-white/20 rounded-2xl"
                    style={{
                      width: scale * (isCenter ? 120 : 80),
                      height: scale * (isCenter ? 50 : 34),
                      boxShadow: "0 0 30px rgba(255,255,255,0.05)",
                    }}
                  />
                </LoopView>
              </View>
            );
          })}
        </View>
      </View>

      <View
        className="absolute left-0 right-0 flex-row justify-center gap-1"
        style={{ top: height - 16, opacity: 0.2 }}
      >
        {MARKS.map((height, i) => (
          <View key={i} className="bg-white/40" style={{ width: 1.5, height, flexShrink: 0 }} />
        ))}
      </View>
      <View className="absolute left-1/2 -ml-[1.4px]" style={{ top: height - 32 }}>
        <LoopView from={{ opacity: 0.3 }} to={{ opacity: 0.6 }} duration={750} easing={EASE} reverse>
          <View className="w-[2.8px] h-12 bg-white/40 rounded-full" />
        </LoopView>
      </View>
    </View>
  );
}
