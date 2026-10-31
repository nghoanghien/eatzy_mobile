import React from "react";
import { View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { CustomerLoginForm } from "../../src/features/auth";

export default function CustomerLoginRoute() {
  if (__DEV__) {
    console.log("[CustomerLoginRoute] Rendering login screen matching eatzy_frontend");
  }
  return (
    <View className="flex-1 bg-black">
      <StatusBar style="light" translucent />
      <CustomerLoginForm />
    </View>
  );
}

