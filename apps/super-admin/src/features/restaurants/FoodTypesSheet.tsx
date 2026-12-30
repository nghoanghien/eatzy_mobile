import React, { useState } from "react";
import { Text, View } from "react-native";
import { EmptyState, ShimmerBox, webTiming } from "@repo/app-ui";
import type { FoodType } from "@repo/types";
import { ChevronRight, MotiView, Plus, Pressable, RefreshCw, UtensilsCrossed } from "@repo/ui";
import { Avatar, Button, Filled, SheetBody, SheetFrame, type SheetState } from "@repo/app-ui/kit";
import { FoodTypeForm } from "./FoodTypeForm";
import { useFoodTypes } from "./foodTypes";

/** The lists of the Home page, with the form of one of them a step further inside. */
export function FoodTypesSheet({ sheet }: { sheet: SheetState }) {
  /** The one in the form; `null` for a new one, `undefined` for none. */
  const [open, setOpen] = useState<FoodType | null>();
  const { data: types, isError, refetch } = useFoodTypes();
  const isForm = open !== undefined;
  const back = () => setOpen(undefined);

  return (
    <SheetFrame
      sheet={sheet}
      title={!isForm ? "Food Types" : open ? "Edit Food Type" : "Add Food Type"}
      subtitle={isForm ? undefined : "The lists on the Home page of the customers"}
      onBack={isForm ? back : undefined}
    >
      <MotiView
        key={isForm ? "form" : "list"}
        from={{ opacity: 0, translateX: isForm ? 20 : -20 }}
        animate={{ opacity: 1, translateX: 0 }}
        transition={webTiming(200)}
        className="flex-1"
      >
        {isForm ? (
          <FoodTypeForm type={open} types={types ?? []} onDone={back} />
        ) : (
          <SheetBody
            footer={<Button label="Add food type" icon={Plus} disabled={!types} onPress={() => setOpen(null)} />}
          >
            <Filled>
              <View className="gap-2">
                {types?.map((type) => (
                  <Pressable
                    key={type.id}
                    onPress={() => setOpen(type)}
                    accessibilityRole="button"
                    accessibilityLabel={`Edit ${type.name}`}
                    className="flex-row items-center gap-4 rounded-[28px] border border-gray-100/50 bg-white p-3 pr-4 active:scale-[0.98]"
                  >
                    <Avatar isStore uri={type.image} size={52} radius={18} />
                    <Text numberOfLines={1} className="flex-1 text-[15px] font-bold text-gray-900">
                      {type.name}
                    </Text>
                    <ChevronRight size={18} color="#9CA3AF" />
                  </Pressable>
                ))}
                {types || isError
                  ? null
                  : [0, 1, 2, 3].map((i) => (
                      <View key={i} className="flex-row items-center gap-4 rounded-[28px] bg-white p-3">
                        <View className="h-[52px] w-[52px] rounded-[18px] bg-gray-100" />
                        <ShimmerBox tone="gray100" className="h-4 w-32 rounded-md" />
                      </View>
                    ))}
              </View>
              {types?.length === 0 ? (
                <EmptyState
                  className="py-16"
                  icon={UtensilsCrossed}
                  title="No food types yet"
                  description="Customers find the stores by them on the Home page."
                />
              ) : null}
              {isError && !types ? (
                <EmptyState
                  className="py-16"
                  icon={RefreshCw}
                  title="Could not load the food types"
                  description="Check your connection and try again."
                  buttonText="Try again"
                  onButtonPress={() => void refetch()}
                />
              ) : null}
            </Filled>
          </SheetBody>
        )}
      </MotiView>
    </SheetFrame>
  );
}
