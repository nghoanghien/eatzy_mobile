import React from "react";
import { SafeAreaView } from "react-native-safe-area-context";
import { KeyboardAwareScreen } from "@repo/ui";
import { CustomerLoginForm } from "../../src/features/auth";

export default function CustomerLoginRoute() {
  if (__DEV__) {
    console.log("[CustomerLoginRoute] Rendering login screen");
  }
  return (
    <SafeAreaView className="flex-1 bg-dark">
      <KeyboardAwareScreen
        contentContainerClassName="flex-grow justify-center px-6 py-8"
        bottomOffset={24}
      >
        <CustomerLoginForm />
      </KeyboardAwareScreen>
    </SafeAreaView>
  );
}
