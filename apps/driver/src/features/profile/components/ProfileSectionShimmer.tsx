import React from "react";
import { View } from "react-native";
import { MotiView, Skeleton } from "@repo/ui";

type ProfileSectionType = "personal" | "vehicle" | "bank" | "notifications";

function HeaderShimmer({ badgeColor }: { badgeColor: string }) {
  return (
    <View className="gap-2 mb-8">
      <View className="flex-row items-center gap-2">
        <View className={`px-2.5 py-0.5 rounded-lg ${badgeColor} w-24 h-4 overflow-hidden opacity-60`}>
          <Skeleton width="100%" height="100%" rounded="sm" />
        </View>
      </View>
      <Skeleton width="85%" height={40} rounded="xl" />
      <Skeleton width={256} height={20} rounded="md" />
    </View>
  );
}

export function ProfileSectionShimmer({ type }: { type: ProfileSectionType }) {
  if (type === "personal") {
    return (
      <MotiView
        from={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="gap-8 pt-2"
      >
        <HeaderShimmer badgeColor="bg-lime-100" />
        <View className="gap-5">
          {[1, 2, 3, 4].map((i) => (
            <View key={i} className="gap-1.5">
              <Skeleton width={80} height={12} rounded="full" className="ml-1" />
              <Skeleton
                width="100%"
                height={56}
                rounded="3xl"
                className="bg-slate-50"
                delay={i * 60}
              />
            </View>
          ))}
          <View className="gap-1.5">
            <Skeleton width={96} height={12} rounded="full" className="ml-1" />
            <Skeleton
              width="100%"
              height={100}
              rounded="3xl"
              className="bg-slate-50"
              delay={300}
            />
          </View>
        </View>
      </MotiView>
    );
  }

  if (type === "vehicle") {
    return (
      <MotiView
        from={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="gap-8 pt-2"
      >
        <HeaderShimmer badgeColor="bg-blue-100" />
        <View className="overflow-hidden rounded-[32px] bg-white border border-gray-100 p-6 gap-6">
          <View className="w-full aspect-[4/3]">
            <Skeleton width="100%" height="100%" rounded="2xl" className="bg-slate-50" />
          </View>
          <View className="gap-4 w-full">
            {[1, 2, 3, 4].map((i) => (
              <View key={i} className="gap-2">
                <Skeleton width={80} height={12} rounded="full" delay={i * 60} />
                <Skeleton width="75%" height={28} rounded="md" delay={i * 60} />
              </View>
            ))}
          </View>
        </View>

        <View className="gap-6">
          {[1, 2].map((i) => (
            <View key={i} className="bg-slate-50 rounded-[28px] p-6">
              <View className="flex-row justify-between items-center mb-4">
                <View className="flex-row items-center gap-3">
                  <Skeleton width={40} height={40} rounded="xl" />
                  <Skeleton width={128} height={20} rounded="md" />
                </View>
                <Skeleton width={64} height={24} rounded="lg" />
              </View>
              <View className="w-full aspect-video">
                <Skeleton
                  width="100%"
                  height="100%"
                  rounded="2xl"
                  className="bg-white border-2 border-dashed border-gray-100"
                />
              </View>
            </View>
          ))}
        </View>
      </MotiView>
    );
  }

  if (type === "bank") {
    return (
      <MotiView
        from={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="gap-8 pt-2"
      >
        <HeaderShimmer badgeColor="bg-indigo-100" />
        <View className="overflow-hidden rounded-[36px] bg-[#1A1A1A] p-8 h-[280px] justify-between">
          <View className="flex-row justify-between items-start">
            <View className="flex-row items-center gap-4">
              <Skeleton width={56} height={56} rounded="2xl" className="bg-white/10" />
              <View className="gap-2">
                <Skeleton width={96} height={12} rounded="full" className="bg-white/10" />
                <Skeleton width={160} height={24} rounded="md" className="bg-white/10" />
              </View>
            </View>
            <Skeleton width={80} height={32} rounded="xl" className="bg-white/10" />
          </View>
          <View className="gap-6">
            <View className="gap-2">
              <Skeleton width={80} height={12} rounded="full" className="bg-white/10" />
              <Skeleton width="75%" height={32} rounded="md" className="bg-white/10" />
            </View>
            <View className="flex-row justify-between items-end">
              <View className="gap-2">
                <Skeleton width={80} height={12} rounded="full" className="bg-white/10" />
                <Skeleton width={144} height={24} rounded="md" className="bg-white/10" />
              </View>
              <Skeleton width={64} height={40} rounded="lg" className="bg-white/10" />
            </View>
          </View>
        </View>
        <View className="gap-6">
          <Skeleton width="100%" height={96} rounded="3xl" className="bg-slate-50" />
          <Skeleton width="100%" height={144} rounded="3xl" className="bg-slate-50" />
        </View>
      </MotiView>
    );
  }

  if (type === "notifications") {
    return (
      <MotiView
        from={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="gap-8 pt-2"
      >
        {[1, 2].map((section) => (
          <View
            key={section}
            className="bg-white rounded-[32px] overflow-hidden border border-gray-100"
          >
            <View className="px-6 py-5 border-b border-gray-50 bg-gray-50/30">
              <Skeleton width={128} height={16} rounded="md" />
            </View>
            <View>
              {[1, 2, 3].map((i) => (
                <View
                  key={i}
                  className={`px-6 py-5 flex-row items-center justify-between ${
                    i > 1 ? "border-t border-gray-50" : ""
                  }`}
                >
                  <View className="flex-row gap-4">
                    <Skeleton width={40} height={40} rounded="2xl" />
                    <View className="gap-2">
                      <Skeleton width={96} height={16} rounded="md" />
                      <Skeleton width={176} height={12} rounded="full" />
                    </View>
                  </View>
                  <Skeleton width={48} height={24} rounded="full" />
                </View>
              ))}
            </View>
          </View>
        ))}
      </MotiView>
    );
  }

  return null;
}
