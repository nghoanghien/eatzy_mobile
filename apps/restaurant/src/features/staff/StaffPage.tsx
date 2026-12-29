import React, { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import {
  EmptyState,
  FadeUp,
  ItemSheet,
  ProfileSubPage,
  PullToRefresh,
  ShimmerBox,
  useItemSheetHandle,
  useReload,
} from "@repo/app-ui";
import { Avatar, Pill, type Tone } from "@repo/app-ui/kit";
import { ChevronRight, Lock, Plus, Pressable, RefreshCw, Users } from "@repo/ui";
import { ROLES } from "@/features/auth/access";
import type { StaffMember, StaffRole } from "@/services/restaurant-api/staff";
import { StaffSheet } from "./StaffSheet";
import { useStaff } from "./useStaff";

const TONES: Record<StaffRole, Tone> = { MANAGER: "purple", CASHIER: "blue", KITCHEN: "amber" };
type Form = { id: number; member?: StaffMember };
const NEW: Form = { id: 0 };

/** The people of the store with an account of their own. Only the owner sees it. */
export function StaffPage({ isOpen, onBack }: { isOpen: boolean; onBack: () => void }) {
  const [isSeen, setIsSeen] = useState(isOpen);
  useEffect(() => {
    if (isOpen) setIsSeen(true);
  }, [isOpen]);
  const { staff, isError, refresh, write } = useStaff(isSeen);
  const { isReloading, reload } = useReload(refresh);
  const { handle, open } = useItemSheetHandle<Form>();

  return (
    <>
      <ProfileSubPage
        title="Staff"
        onBack={onBack}
        refreshControl={<PullToRefresh onRefresh={reload} />}
        actions={
          <Pressable
            onPress={() => open(NEW)}
            accessibilityRole="button"
            accessibilityLabel="Add somebody"
            className="h-11 w-11 items-center justify-center rounded-full bg-lime-500 active:scale-90"
          >
            <Plus size={20} color="#FFFFFF" strokeWidth={3} />
          </Pressable>
        }
      >
        <Text className="mb-5 mt-2 px-1 text-[13px] font-medium leading-[19px] text-gray-500">
          Everybody signs in with their own account and only sees what their role needs. The wallet and this page stay
          with you.
        </Text>
        {isError && !staff && !isReloading ? (
          <EmptyState
            className="py-12"
            icon={RefreshCw}
            title="Could not load your staff"
            description="Check your connection and try again."
            buttonText="Try again"
            onButtonPress={() => void reload()}
          />
        ) : !staff || isReloading ? (
          <View className="gap-2">
            {[0, 1, 2].map((row) => (
              <ShimmerBox key={row} tone="gray100" className="h-[92px] rounded-[28px]" />
            ))}
          </View>
        ) : staff.length === 0 ? (
          <EmptyState
            className="py-12"
            icon={Users}
            title="You work alone for now"
            description="Add a manager, a cashier or somebody in the kitchen."
            buttonText="Add somebody"
            onButtonPress={() => open(NEW)}
          />
        ) : (
          <View className="gap-2">
            {staff.map((member, i) => (
              <FadeUp key={member.id} delay={Math.min(i, 6) * 40}>
                <StaffCard member={member} onOpen={() => open({ id: member.id, member })} />
              </FadeUp>
            ))}
          </View>
        )}
      </ProfileSubPage>
      <ItemSheet handle={handle} first={null} delay={0} isKeyed>
        {(sheet, key) =>
          sheet.item ? <StaffSheet key={key} sheet={sheet} member={sheet.item.member} write={write} /> : null
        }
      </ItemSheet>
    </>
  );
}

function StaffCard({ member, onOpen }: { member: StaffMember; onOpen: () => void }) {
  const { name, email, role, isActive } = member;
  const label = ROLES[role].label;
  return (
    <Pressable
      onPress={onOpen}
      accessibilityRole="button"
      accessibilityLabel={`${name || email}, ${label}${isActive ? "" : ", locked"}`}
      className="flex-row items-center gap-4 rounded-[28px] border border-gray-100/60 bg-white p-4 active:scale-[0.98]"
      style={styles.card}
    >
      <View style={isActive ? undefined : styles.off}>
        <Avatar name={name} size={52} radius={26} />
      </View>
      <View className="flex-1">
        <Text numberOfLines={1} className="text-[15px] font-bold tracking-tight text-[#1A1A1A]">
          {name || "Unknown name"}
        </Text>
        <Text numberOfLines={1} className="mt-0.5 text-xs font-medium text-gray-400">
          {email || "No email address"}
        </Text>
        <View className="mt-2 flex-row gap-1.5">
          <Pill label={label} tone={TONES[role]} />
          {isActive ? null : <Pill label="Locked" tone="red" icon={Lock} />}
        </View>
      </View>
      <ChevronRight size={20} color="#D1D5DB" />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { boxShadow: "0 4px 25px rgba(0,0,0,0.03)" },
  off: { opacity: 0.45 },
});
