import React, { type ReactNode } from "react";
import { Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { EmptyState, ProfileSubPage, ProfileValue, ShimmerBox } from "@repo/app-ui";
import { Pill } from "@repo/app-ui/kit";
import type { DriverProfile, VerificationStatus } from "@repo/types";
import { CloudOff, type LucideIcon } from "@repo/ui";
import { useMyProfile } from "./useMyProfile";

export interface PageProps {
  onBack: () => void;
}

export function Value({ label, icon, text }: { label: string; icon: LucideIcon; text?: string | number | null }) {
  return (
    <View>
      <Text className="mb-1 px-1 text-[10px] font-bold uppercase text-gray-400">{label}</Text>
      <ProfileValue icon={icon} text={String(text || "Not set yet")} />
    </View>
  );
}

const STATES = {
  APPROVED: { label: "Approved", tone: "green" },
  PENDING: { label: "Pending", tone: "amber" },
  REJECTED: { label: "Rejected", tone: "red" },
} as const;

export function StatePill({ status }: { status?: VerificationStatus }) {
  const { label, tone } = status ? STATES[status] : ({ label: "None", tone: "gray" } as const);
  return <Pill label={label} tone={tone} />;
}

interface ProfileDataPageProps extends PageProps {
  title: string;
  footer?: ReactNode;
  children: (profile: DriverProfile) => ReactNode;
}

/** A page about the profile, which has to be loaded first. */
export function ProfileDataPage({ title, footer, onBack, children }: ProfileDataPageProps) {
  const insets = useSafeAreaInsets();
  const { profile, isPending, refetch } = useMyProfile();
  return (
    <ProfileSubPage
      title={title}
      onBack={onBack}
      footer={
        profile && footer ? (
          <View className="px-4 pt-3" style={{ paddingBottom: insets.bottom + 16 }}>
            {footer}
          </View>
        ) : undefined
      }
    >
      <View className="mt-6 gap-5 px-1">
        {profile ? (
          children(profile)
        ) : isPending ? (
          Array.from({ length: 5 }, (_, i) => <ShimmerBox key={i} tone="gray100" className="h-16 rounded-3xl" />)
        ) : (
          <EmptyState
            className="py-20"
            icon={CloudOff}
            title="Could not load your profile"
            description="Check your connection and try again."
            buttonText="Try again"
            onButtonPress={() => void refetch()}
          />
        )}
      </View>
    </ProfileSubPage>
  );
}
