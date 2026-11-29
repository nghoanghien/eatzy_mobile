import React, { useEffect, useState } from "react";
import { Text, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { userApi } from "@repo/api";
import type { UserDriver } from "@repo/types";
import { ShimmerBox } from "@repo/app-ui";
import { Check, Pressable, UserSearch } from "@repo/ui";
import { Avatar, Card, ListSkeleton, TextField } from "@repo/app-ui/kit";
import { all, contains } from "@/shared/query";

const TYPING_MS = 500;
const SHORTEST = 2;

export type Account = Pick<UserDriver, "id" | "name" | "email">;

interface AccountPickerProps {
  title: string;
  /** Only the accounts that this filter lets through. */
  among?: string;
  value: Account | null;
  onChange: (account: Account | null) => void;
  error?: string;
}

/** Finds an account by its name or email. */
export function AccountPicker({ title, among = "", value, onChange, error }: AccountPickerProps) {
  const [text, setText] = useState("");
  const [wanted, setWanted] = useState("");
  useEffect(() => {
    const timer = setTimeout(() => setWanted(text.trim()), TYPING_MS);
    return () => clearTimeout(timer);
  }, [text]);

  const found = useQuery({
    queryKey: ["admin-user-search", among, wanted],
    queryFn: async () => {
      const { data } = await userApi.getAllUsers({
        filter: all([contains(["name", "email"], wanted), among]),
        size: 5,
      });
      return (data?.result ?? []) as Account[];
    },
    enabled: wanted.length >= SHORTEST,
  });
  const rows = found.data ?? [];
  // The chosen one stays in sight when something else is typed
  const shown = value && !rows.some(({ id }) => id === value.id) ? [value, ...rows] : rows;

  return (
    <>
      <Card title={title} icon={UserSearch}>
        <TextField
          label="Name or email"
          value={text}
          onChangeText={setText}
          placeholder="Enter at least 2 characters"
          autoCapitalize="none"
          autoCorrect={false}
          error={error}
        />
      </Card>
      {found.isFetching ? (
        <ListSkeleton count={2} gap="gap-3">
          <View className="flex-row items-center gap-3 rounded-[28px] bg-white p-3">
            <ShimmerBox className="h-12 w-12 rounded-full" />
            <View className="flex-1 gap-2">
              <ShimmerBox tone="gray100" className="h-4 w-36 rounded-md" />
              <ShimmerBox tone="gray100" className="h-3 w-44 rounded-md" />
            </View>
          </View>
        </ListSkeleton>
      ) : null}
      {shown.map((row) => {
        const isOn = row.id === value?.id;
        return (
          <Pressable
            key={row.id}
            onPress={() => onChange(isOn ? null : row)}
            accessibilityRole="radio"
            accessibilityState={{ checked: isOn }}
            className={`flex-row items-center gap-3 rounded-[28px] border-2 bg-white p-3 active:scale-[0.98] ${
              isOn ? "border-lime-500" : "border-white"
            }`}
          >
            <Avatar name={row.name} size={46} radius={16} />
            <View className="flex-1">
              <Text numberOfLines={1} className="text-[15px] font-bold text-gray-900">
                {row.name}
              </Text>
              <Text numberOfLines={1} className="text-xs font-medium text-gray-400">
                {row.email}
              </Text>
            </View>
            {isOn ? (
              <View className="h-7 w-7 items-center justify-center rounded-full bg-lime-500">
                <Check size={15} color="#FFFFFF" strokeWidth={3} />
              </View>
            ) : null}
          </Pressable>
        );
      })}
      {found.data && !shown.length ? (
        <View className="items-center gap-2 py-8">
          <UserSearch size={28} color="#9CA3AF" />
          <Text className="text-sm font-semibold text-gray-400">No accounts found</Text>
        </View>
      ) : null}
    </>
  );
}
