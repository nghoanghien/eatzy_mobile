import React from "react";
import { SafeAreaView } from "react-native-safe-area-context";
import { KeyboardAwareScreen } from "@repo/ui";
import { RestaurantLoginForm } from "../../src/features/auth";

export default function RestaurantLoginRoute() {
  return (
    <SafeAreaView className="flex-1 bg-dark">
      <KeyboardAwareScreen
        contentContainerClassName="flex-grow justify-center px-6 py-8"
        bottomOffset={24}
      >
        <RestaurantLoginForm />
      </KeyboardAwareScreen>
    </SafeAreaView>
  );
}
