import React from "react";
import { Redirect } from "expo-router";
import { useRestaurantSession } from "../src/features/auth";

export default function Index() {
  const { status, user } = useRestaurantSession();
  const isAuthenticated =
    status === "authenticated" && user?.role.name === "RESTAURANT";
  return <Redirect href={isAuthenticated ? "/orders" : "/(public)/login"} />;
}
