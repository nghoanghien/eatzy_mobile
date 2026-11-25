import React from "react";
import { Stack, Redirect } from "expo-router";
import { SessionGuard } from "@repo/app-ui";
import { useAuthStore } from "@repo/store";
import { OverlayBackground, OverlayHost } from "@repo/ui";
import { SocketInitializer } from "@/features/socket/components/SocketInitializer";

/** Auth guard for every signed-in route (web: `(protected)` group + middleware). */
export default function ProtectedLayout() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  if (!isAuthenticated) {
    return <Redirect href="/login" />;
  }

  return (
    <SocketInitializer>
      <SessionGuard title="Phiên đăng nhập đã hết hạn" description="Vui lòng đăng nhập lại." />
      <OverlayBackground>
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="(normal)" />
          <Stack.Screen name="checkout" options={{ animation: "slide_from_right" }} />
        </Stack>
      </OverlayBackground>
      {/* Trong SocketProvider: thẻ đơn hàng, tin nhắn trong các lớp phủ cần socket */}
      <OverlayHost />
    </SocketInitializer>
  );
}
