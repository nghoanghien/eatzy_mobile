import React, { useState } from "react";
import { View } from "react-native";
import { sileo } from "@repo/app-ui";
import { AmountField, Button, Sheet, type SheetState } from "@repo/app-ui/kit";
import { restaurantApi } from "@/services/restaurant-api";
import type { DishDto } from "@/services/restaurant-api/menu";
import { tellFailure } from "@/shared/tell";
import { StockSteps } from "./StockSteps";
import type { useRestaurantMenu } from "./useRestaurantMenu";

interface PortionsSheetProps {
  sheet: SheetState;
  dish: DishDto;
  menu: ReturnType<typeof useRestaurantMenu>;
}

/** How many of a dish are left, for the counter and the kitchen. The dish itself is changed by the manager. */
export function PortionsSheet({ sheet, dish, menu }: PortionsSheetProps) {
  const [quantity, setQuantity] = useState(dish.availabilityQuantity);
  const [saving, setSaving] = useState<"amount" | "none" | null>(null);

  const save = async (next: number, by: "amount" | "none") => {
    setSaving(by);
    try {
      await menu.write(() => restaurantApi.menu.setAvailability(dish.id, next));
      sheet.close();
      sileo.success({ title: next > 0 ? `${next} left` : "Sold out", description: dish.name });
    } catch (error) {
      tellFailure("Could not save the stock", error);
    } finally {
      setSaving(null);
    }
  };

  return (
    <Sheet
      sheet={sheet}
      title="Stock"
      subtitle={dish.name}
      height="56%"
      isForm
      footer={
        <>
          <Button
            look="danger"
            label="Sold out"
            disabled={dish.availabilityQuantity === 0 || saving === "amount"}
            isLoading={saving === "none"}
            onPress={() => void save(0, "none")}
          />
          <Button
            label="Save"
            disabled={quantity === dish.availabilityQuantity || saving === "none"}
            isLoading={saving === "amount"}
            onPress={() => void save(quantity, "amount")}
          />
        </>
      }
    >
      <View className="gap-3.5 px-1">
        <AmountField label="Portions left" unit="left" value={quantity} onChange={setQuantity} />
        <StockSteps value={quantity} onChange={setQuantity} />
      </View>
    </Sheet>
  );
}
