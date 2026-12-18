import React, { useEffect, useLayoutEffect, useState, type ReactNode } from "react";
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
import { DrawnWhenSeen } from "@repo/app-ui";
import { useUnreadMessageCount } from "@repo/app-ui/chat";
import { useFlyTarget } from "@/components/fly/flyToCart";
import { useCart } from "@/features/cart/hooks/useCart";
import { DeliveryLocationButton } from "@/features/location";
import { useCurrentOrders } from "@/features/orders/hooks/useCurrentOrders";
import { HEADER_LOOKS, headerLook, type HeaderLook } from "@/features/navigation/headerLook";
import { useHeaderShift } from "@/hooks/useHeaderShift";
import { TABLET_HEADER } from "@/shared/tablet";
import { useUIStore } from "@/store/uiStore";

interface BarActions {
  onMenuPress: () => void;
  onBackPress: () => void;
  onLogoPress: () => void;
  onOrdersPress: () => void;
  onMessagesPress: () => void;
  onSearchPress: () => void;
  onCartPress: () => void;
}

interface TabletHeaderProps extends BarActions {
  /** Home shows a list of restaurants, with a search field in the middle of this bar. */
  isList: boolean;
}

const SIDE = 24;
/** On the screen, without the status bar. */
export const MENU_BUTTON = { left: SIDE, top: (TABLET_HEADER - 44) / 2, size: 44 };

/** As long as a page takes to fade in over another one. The tabs change places at once. */
const FADE_MS = 180;
const isCover = (look: HeaderLook) => look === "restaurant" || look === "messages";

/** 1 while the bar looks like one of `looks`, on the native driver. */
function useLookShown(looks: readonly HeaderLook[]) {
  const [shown] = useState(() => new Animated.Value(looks.includes(headerLook.get()) ? 1 : 0));
  useEffect(() => {
    let last = headerLook.get();
    const show = (look: HeaderLook, duration: number) =>
      Animated.timing(shown, { toValue: looks.includes(look) ? 1 : 0, duration, useNativeDriver: true }).start();
    show(last, 0);
    return headerLook.subscribe((look) => {
      show(look, isCover(look) || isCover(last) ? FADE_MS : 0);
      last = look;
    });
  }, [looks, shown]);
  return shown;
}

const LIGHT = HEADER_LOOKS.filter((look) => look !== "home");

/** What a tablet has instead of the bottom bar: the menu, where to deliver, the orders and the cart (web `HomeHeader`). */
function TabletHeader({ isList, ...actions }: TabletHeaderProps) {
  const insets = useSafeAreaInsets();
  const hiddenBy = useHeaderShift(300);
  const light = useLookShown(LIGHT);
  const [current, setCurrent] = useState(headerLook.get);
  useEffect(() => headerLook.subscribe(setCurrent), []);
  useLayoutEffect(() => headerLook.setIsList(isList), [isList]);
  const height = insets.top + TABLET_HEADER;

  return (
    <>
      <Animated.View pointerEvents="none" style={[styles.strip, { height: insets.top, opacity: light }]} />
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
        {/* All of them are there, so that changing one for another takes no more than a frame */}
        {HEADER_LOOKS.map((look) => (
          <Bar key={look} look={look} isCurrent={look === current} {...actions} />
        ))}
      </Animated.View>
    </>
  );
}

interface BarProps extends BarActions {
  look: HeaderLook;
  isCurrent: boolean;
}

const Bar = React.memo(function Bar({
  look,
  isCurrent,
  onMenuPress,
  onBackPress,
  onLogoPress,
  onOrdersPress,
  onMessagesPress,
  onSearchPress,
  onCartPress,
}: BarProps) {
  const insets = useSafeAreaInsets();
  const isMenuAway = useUIStore((s) => s.isMenuButtonAway);
  const [looks] = useState([look]);
  const shown = useLookShown(looks);
  const { activeOrdersCount } = useCurrentOrders();
  const unreadCount = useUnreadMessageCount();
  /** Over the photo of Home. */
  const isDark = look === "home";

  return (
    <Animated.View
      pointerEvents={isCurrent ? "box-none" : "none"}
      importantForAccessibility={isCurrent ? "auto" : "no-hide-descendants"}
      accessibilityElementsHidden={!isCurrent}
      style={[StyleSheet.absoluteFill, { opacity: shown }]}
    >
      <DrawnWhenSeen>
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
            {isCover(look) ? (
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
            {look === "tab" || look === "restaurant" ? (
              <BarButton
                isDark={false}
                label="Messages"
                icon={BellRing}
                count={unreadCount}
                onPress={onMessagesPress}
              />
            ) : null}
            {isDark ? <BarButton isDark label="Search" icon={Search} onPress={onSearchPress} /> : null}
            {isCover(look) ? null : <CartButton isDark={isDark} isShort={look === "list"} onPress={onCartPress} />}
          </View>
        </View>
      </DrawnWhenSeen>
    </Animated.View>
  );
});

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
  strip: { position: "absolute", top: 0, left: 0, right: 0, zIndex: 49, backgroundColor: "#F7F7F7" },
  amount: { fontVariant: ["tabular-nums"] },
  bar: { position: "absolute", top: 0, left: 0, right: 0, zIndex: 50 },
});

/** The shell renders on every page change. */
export default React.memo(TabletHeader);
