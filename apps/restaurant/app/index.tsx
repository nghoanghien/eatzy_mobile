import React from "react";
import { Redirect } from "expo-router";
import { useRestaurantSession } from "@/features/auth";

export default function Index() {
  const { status, user } = useRestaurantSession();
  return <Redirect href={status === "authenticated" && user?.role.name === "RESTAURANT" ? "/orders" : "/login"} />;
}
