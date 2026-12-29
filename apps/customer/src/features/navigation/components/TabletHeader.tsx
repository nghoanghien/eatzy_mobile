import React, { useContext, useEffect, useRef, useState, type ReactNode } from "react";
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
import { DrawnWhenSeen, useIdleReady, useIsTablet } from "@repo/app-ui";
import { useUnreadCount } from "@/features/inbox/useCustomerInbox";
import { useFlyTarget } from "@/components/fly/flyToCart";
import { useCart } from "@/features/cart/hooks/useCart";
import { DeliveryLocationButton } from "@/features/location";
import { useCurrentOrders } from "@/features/orders/hooks/useCurrentOrders";
import { BarActionsContext } from "@/features/navigation/barActions";
import { TAB_LOOKS, headerLook, type HeaderLook, type TabLook } from "@/features/navigation/headerLook";
import { useHeaderShift } from "@/hooks/useHeaderShift";
import { TABLET_HEADER } from "@/shared/tablet";
import { useUIStore } from "@/store/uiStore";

const SIDE = 24;
/** On the screen, without the status bar. */
export const MENU_BUTTON = { left: SIDE, top: (TABLET_HEADER - 44) / 2, size: 44 };

/** Where the address is in the bar of Home, on the screen. For what shows it once more, over a blurred page. */
export const homeAddress = { left: 200, width: 320 };

/** 1 while the bar of the tabs looks like one of `looks`, on the native driver: the pages change just like that. */
function useLookShown(looks: readonly TabLook[]) {
  const [shown] = useState(() => new Animated.Value(looks.includes(headerLook.get()) ? 1 : 0));
  useEffect(() => {
    const show = (look: TabLook) =>
      Animated.timing(shown, { toValue: looks.includes(look) ? 1 : 0, duration: 0, useNativeDriver: true }).start();
    show(headerLook.get());
    return headerLook.subscribe(show);
  }, [looks, shown]);
  return shown;
}

const LIGHT = TAB_LOOKS.filter((look) => look !== "home");

/** What a tablet has instead of the bottom bar: the menu, where to deliver, the orders and the cart (web `HomeHeader`). */
export const TabsHeader = React.memo(function TabsHeader() {
  const insets = useSafeAreaInsets();
  const hiddenBy = useHeaderShift(300);
  const isPrepared = useIdleReady(700);
  const height = insets.top + TABLET_HEADER;

  return (
    <>
      <LightStrip />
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
        {/* All of them are there soon, so that changing one for another takes no more than a frame */}
        {TAB_LOOKS.map((look) => (
          <TabBar key={look} look={look} isPrepared={isPrepared} />
        ))}
      </Animated.View>
    </>
  );
});

/** Behind the status bar, where the bar itself may have gone. */
function LightStrip() {
  const { top } = useSafeAreaInsets();
  const light = useLookShown(LIGHT);
  return (
    <Animated.View pointerEvents="none" style={[styles.strip, { opacity: light }]}>
      <View style={[styles.light, { height: top }]} />
    </Animated.View>
  );
}

const TabBar = React.memo(function TabBar({ look, isPrepared }: { look: TabLook; isPrepared: boolean }) {
  const [looks] = useState([look]);
  const shown = useLookShown(looks);
  const [isCurrent, setIsCurrent] = useState(() => headerLook.get() === look);
  useEffect(() => headerLook.subscribe((next) => setIsCurrent(next === look)), [look]);
  const wasCurrent = useRef(false);
  if (isCurrent) wasCurrent.current = true;
  return (
    // Nothing but the opacity on this view: any other change would also send the opacity it had before, and show the bar
    // of the page that was left once more
    <Animated.View pointerEvents="box-none" style={[StyleSheet.absoluteFill, { opacity: shown }]}>
      <DrawnWhenSeen>
        <View
          collapsable={false}
          pointerEvents={isCurrent ? "box-none" : "none"}
          importantForAccessibility={isCurrent ? "auto" : "no-hide-descendants"}
          accessibilityElementsHidden={!isCurrent}
          style={StyleSheet.absoluteFill}
        >
          {isPrepared || wasCurrent.current ? <Bar look={look} /> : null}
        </View>
      </DrawnWhenSeen>
    </Animated.View>
  );
});

/** The bar of a page over the tabs. It is a part of that page, and so comes and goes together with it. */
export const PageHeader = React.memo(function PageHeader({ look }: { look: "restaurant" | "messages" | "tab" }) {
  const insets = useSafeAreaInsets();
  if (!useIsTablet()) return null;
  return (
    <View pointerEvents="box-none" style={[styles.bar, { height: insets.top + TABLET_HEADER + 12 }]}>
      <Bar look={look} />
    </View>
  );
});

const Bar = React.memo(function Bar({ look }: { look: HeaderLook }) {
  const insets = useSafeAreaInsets();
  const {
    onMenuPress,
    onBackPress,
    onLeaveList,
    onLogoPress,
    onOrdersPress,
    onMessagesPress,
    onSearchPress,
    onCartPress,
  } = useContext(BarActionsContext);
  const isMenuAway = useUIStore((s) => s.isMenuButtonAway);
  const { activeOrdersCount } = useCurrentOrders();
  const unreadCount = useUnreadCount();
  /** Over the photo of Home. */
  const isDark = look === "home";
  const isCover = look === "restaurant" || look === "messages";
  const leadsBack = isCover || look === "list" || look === "account";

  return (
    <>
      {/* On the page with the messages, their tabs are in between */}
      {isDark || look === "messages" ? null : (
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
          {leadsBack ? (
            <BarButton
              isDark={false}
              label="Back"
              icon={ArrowLeft}
              onPress={look === "list" ? onLeaveList : look === "account" ? onLogoPress : onBackPress}
            />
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
            <View
              className="ml-2 min-w-0 flex-shrink"
              onLayout={({ nativeEvent: { layout } }) => {
                homeAddress.left = SIDE + layout.x;
                homeAddress.width = layout.width;
              }}
            >
              <DeliveryLocationButton variant="compact" />
            </View>
          ) : null}
        </View>

        <View className="flex-row items-center gap-3">
          <BarButton
            isDark={isDark}
            label="Current orders"
            icon={Truck}
            count={activeOrdersCount}
            onPress={onOrdersPress}
          >
            {look === "list" ? null : (
              <Text
                className={`font-anton text-[15px] font-bold uppercase leading-[22px] tracking-wide ${inkOf(isDark)}`}
              >
                Current orders
              </Text>
            )}
          </BarButton>
          {look === "tab" || look === "account" || look === "restaurant" ? (
            <BarButton isDark={false} label="Messages" icon={BellRing} count={unreadCount} onPress={onMessagesPress} />
          ) : null}
          {isDark ? <BarButton isDark label="Search" icon={Search} onPress={onSearchPress} /> : null}
          {isCover ? null : <CartButton isDark={isDark} isShort={look === "list"} onPress={onCartPress} />}
        </View>
      </View>
    </>
  );
});

/** What the menu grows out of. In the colours of the page that is asked for, which is there before the menu has gone. */
export function MenuButtonStandIn() {
  const [isDark, setIsDark] = useState(() => headerLook.get() === "home");
  useEffect(() => headerLook.subscribe((look) => setIsDark(look === "home")), []);
  return <MenuButtonFace isDark={isDark} />;
}

function MenuButtonFace({ isDark }: { isDark: boolean }) {
  return (
    <View
      className={`h-full w-full items-center justify-center rounded-2xl ${isDark ? "bg-white/10" : "border border-gray-200 bg-gray-100"}`}
    >
      <Menu size={20} strokeWidth={2.3} color={isDark ? "#FFFFFF" : "#111827"} />
    </View>
  );
}

const inkOf = (isDark: boolean) => (isDark ? "text-white" : "text-gray-900");

interface BarButtonProps {
  isDark: boolean;
  /** Read out. */
  label: string;
  /** Next to the icon. */
  children?: ReactNode;
  icon: LucideIcon;
  count?: number;
  onPress: () => void;
}

function BarButton({ isDark, label, children, icon: Icon, count = 0, onPress }: BarButtonProps) {
  const ink = isDark ? "#FFFFFF" : "#111827";
  return (
    <Pressable onPress={onPress} accessibilityLabel={label} className="active:scale-95">
      <Glass
        className={`h-11 min-w-[44px] flex-row items-center justify-center gap-2.5 rounded-2xl border backdrop-blur-md ${
          children ? "px-4" : ""
        } ${isDark ? "border-white/20 bg-white/10" : "border-gray-200 bg-gray-100"}`}
      >
        <Icon size={20} strokeWidth={2.3} color={ink} />
        {children}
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
      <BarButton isDark={isDark} label="Cart" icon={ShoppingCart} count={carts.length} onPress={onPress}>
        {carts.length > 0 && !isShort ? (
          <Text className={`text-[15px] font-bold tracking-tight ${inkOf(isDark)}`} style={styles.amount}>
            {formatVnd(totalPrice)}
          </Text>
        ) : null}
      </BarButton>
    </View>
  );
}

const styles = StyleSheet.create({
  strip: { position: "absolute", top: 0, left: 0, right: 0, zIndex: 49 },
  light: { backgroundColor: "#F7F7F7" },
  amount: { fontVariant: ["tabular-nums"] },
  bar: { position: "absolute", top: 0, left: 0, right: 0, zIndex: 50 },
});
