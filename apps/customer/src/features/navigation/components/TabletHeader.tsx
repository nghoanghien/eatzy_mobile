import React, { useEffect, useState } from "react";
import { Animated, StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { formatVnd } from "@repo/lib";
import {
  ArrowLeft,
  BellRing,
  Glass,
  Menu,
  MotiView,
  Pressable,
  Search,
  ShoppingCart,
  Truck,
  type LucideIcon,
} from "@repo/ui";
import { tabTarget } from "@repo/app-ui";
import { useUnreadMessageCount } from "@repo/app-ui/chat";
import { useFlyTarget } from "@/components/fly/flyToCart";
import { useCart } from "@/features/cart/hooks/useCart";
import { DeliveryLocationButton } from "@/features/location";
import { useCurrentOrders } from "@/features/orders/hooks/useCurrentOrders";
import { useHeaderShift } from "@/hooks/useHeaderShift";
import { TABLET_HEADER } from "@/shared/tablet";
import { useUIStore } from "@/store/uiStore";

interface TabletHeaderProps {
  /** The page over the tabs, if there is one. */
  cover: "restaurant" | "messages" | "page" | null;
  /** Home shows a list of restaurants, with a search field in the middle of this bar. */
  isList: boolean;
  onMenuPress: () => void;
  onBackPress: () => void;
  onLogoPress: () => void;
  onOrdersPress: () => void;
  onMessagesPress: () => void;
  onSearchPress: () => void;
  onCartPress: () => void;
}

const SIDE = 24;
/** On the screen, without the status bar. */
export const MENU_BUTTON = { left: SIDE, top: (TABLET_HEADER - 44) / 2, size: 44 };

/** The tab on the screen, from the tap on. */
function useTabTarget() {
  const [tab, setTab] = useState(tabTarget.get());
  useEffect(() => tabTarget.subscribe(setTab), []);
  return tab;
}

/** What a tablet has instead of the bottom bar: the menu, where to deliver, the orders and the cart (web `HomeHeader`). */
function TabletHeader({
  cover,
  isList,
  onMenuPress,
  onBackPress,
  onLogoPress,
  onOrdersPress,
  onMessagesPress,
  onSearchPress,
  onCartPress,
}: TabletHeaderProps) {
  const insets = useSafeAreaInsets();
  const isMenuAway = useUIStore((s) => s.isMenuButtonAway);
  const hiddenBy = useHeaderShift(300);
  const isHome = useTabTarget() === "home" && !cover;
  /** Over the photo of Home. */
  const isDark = isHome && !isList;
  const { activeOrdersCount } = useCurrentOrders();
  const unreadCount = useUnreadMessageCount();
  const height = insets.top + TABLET_HEADER;

  return (
    <>
      {isDark ? null : <View pointerEvents="none" style={[styles.strip, { height: insets.top }]} />}
      <Animated.View
        pointerEvents="box-none"
        style={[
          styles.bar,
          {
            height: height + 12,
            transform: [{ translateY: hiddenBy.interpolate({ inputRange: [0, 1], outputRange: [0, -height - 12] }) }],
          },
        ]}
      >
        {/* On the page with the messages, their tabs are in between */}
        {isDark || cover === "messages" ? null : (
          <LinearGradient
            pointerEvents="none"
            colors={["#F7F7F7", "#F7F7F7", "rgba(247,247,247,0)"]}
            locations={[0, 0.86, 1]}
            style={StyleSheet.absoluteFill}
          />
        )}
        <View
          className="flex-row items-center justify-between gap-6"
          style={{ height: TABLET_HEADER, marginTop: insets.top, paddingHorizontal: SIDE }}
          pointerEvents="box-none"
        >
          <View className="min-w-0 flex-shrink flex-row items-center gap-3">
            {cover === "restaurant" || cover === "messages" ? (
              <BarButton isDark={false} label="Back" icon={ArrowLeft} onPress={onBackPress} />
            ) : (
              <View style={{ opacity: isMenuAway ? 0 : 1 }}>
                <BarButton isDark={isDark} label="Menu" icon={Menu} onPress={onMenuPress} />
              </View>
            )}
            <Pressable onPress={onLogoPress} accessibilityLabel="Home" className="active:scale-[0.96]">
              <Text
                className={`font-anton text-[30px] font-black leading-[42px] tracking-tight ${isDark ? "text-white" : "text-gray-900"}`}
              >
                my.<Text className={isDark ? "text-white/90" : "text-gray-700"}>Eatzy</Text>
              </Text>
            </Pressable>
            {isDark ? (
              <View className="ml-2 min-w-0 flex-shrink">
                <DeliveryLocationButton variant="compact" />
              </View>
            ) : null}
          </View>

          <View className="flex-row items-center gap-3">
            <BarButton
              isDark={isDark}
              label="Current orders"
              text={isList && isHome ? undefined : "Current orders"}
              icon={Truck}
              count={activeOrdersCount}
              onPress={onOrdersPress}
            />
            {isHome || cover === "messages" ? null : (
              <BarButton
                isDark={false}
                label="Messages"
                icon={BellRing}
                count={unreadCount}
                onPress={onMessagesPress}
              />
            )}
            {isDark ? <BarButton isDark label="Search" icon={Search} onPress={onSearchPress} /> : null}
            {cover === "restaurant" || cover === "messages" ? null : (
              <CartButton isDark={isDark} isShort={isList && isHome} onPress={onCartPress} />
            )}
          </View>
        </View>
      </Animated.View>
    </>
  );
}

/** The menu button as the menu grows out of it. */
export function MenuButtonFace({ isDark }: { isDark: boolean }) {
  return (
    <View
      className={`h-full w-full items-center justify-center rounded-2xl ${isDark ? "bg-white/10" : "border border-gray-200 bg-gray-100"}`}
    >
      <Menu size={20} strokeWidth={2.3} color={isDark ? "#FFFFFF" : "#111827"} />
    </View>
  );
}

interface BarButtonProps {
  isDark: boolean;
  /** Read out, and next to the icon when it is given as `text` too. */
  label: string;
  text?: string;
  icon: LucideIcon;
  count?: number;
  onPress: () => void;
}

function BarButton({ isDark, label, text, icon: Icon, count = 0, onPress }: BarButtonProps) {
  const ink = isDark ? "#FFFFFF" : "#111827";
  return (
    <Pressable onPress={onPress} accessibilityLabel={label} className="active:scale-95">
      <Glass
        className={`h-11 min-w-[44px] flex-row items-center justify-center gap-2.5 rounded-2xl border backdrop-blur-md ${
          text ? "px-4" : ""
        } ${isDark ? "border-white/20 bg-white/10" : "border-gray-200 bg-gray-100"}`}
      >
        <Icon size={20} strokeWidth={2.3} color={ink} />
        {text ? (
          <Text className="font-anton text-sm uppercase tracking-wide" style={{ color: ink }}>
            {text}
          </Text>
        ) : null}
      </Glass>
      <Badge count={count} />
    </Pressable>
  );
}

function Badge({ count }: { count: number }) {
  if (count <= 0) return null;
  return (
    <MotiView
      key={count}
      from={{ scale: 0.6, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ type: "spring", stiffness: 300, damping: 15 }}
      pointerEvents="none"
      className="absolute -right-1.5 -top-1.5 h-[20px] min-w-[20px] items-center justify-center rounded-full border border-white bg-primary px-1"
    >
      <Text className="text-[10px] font-black leading-[13px] text-black">{count}</Text>
    </MotiView>
  );
}

/** With what everything in the baskets costs. */
function CartButton({ isDark, isShort, onPress }: { isDark: boolean; isShort: boolean; onPress: () => void }) {
  const { carts, totalPrice } = useCart();
  const ref = useFlyTarget("header-cart-button");
  return (
    <View ref={ref} collapsable={false}>
      <BarButton
        isDark={isDark}
        label="Cart"
        text={carts.length > 0 && !isShort ? formatVnd(totalPrice) : undefined}
        icon={ShoppingCart}
        count={carts.length}
        onPress={onPress}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  strip: { position: "absolute", top: 0, left: 0, right: 0, zIndex: 49, backgroundColor: "#F7F7F7" },
  bar: { position: "absolute", top: 0, left: 0, right: 0, zIndex: 50 },
});

/** The shell renders on every page change. */
export default React.memo(TabletHeader);
