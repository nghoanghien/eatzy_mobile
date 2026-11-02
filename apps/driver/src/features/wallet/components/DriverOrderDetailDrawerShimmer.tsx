import React from "react";
import { MotiView, Skeleton } from "@repo/ui";

export default function DriverOrderDetailDrawerShimmer() {
  return (
    <MotiView from={{ opacity: 0 }} animate={{ opacity: 1 }} className="gap-4 p-4">
      <Skeleton width="100%" height={84} rounded="3xl" />
      <Skeleton width="100%" height={200} rounded="3xl" delay={60} />
      <Skeleton width="100%" height={220} rounded="3xl" delay={120} />
      <Skeleton width="100%" height={200} rounded="3xl" delay={180} />
    </MotiView>
  );
}
