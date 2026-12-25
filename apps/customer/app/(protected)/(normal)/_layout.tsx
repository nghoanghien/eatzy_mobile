import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { View } from "react-native";
import { Stack, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import HomeHeader, { HeaderFade } from "@/features/home/components/HomeHeader";
import BottomNav from "@/features/navigation/components/BottomNav";
import TabletMenu from "@/features/navigation/components/TabletMenu";
import { BarActionsContext, type BarActions } from "@/features/navigation/barActions";
import { coverOf, headerLook } from "@/features/navigation/headerLook";
import { backOfPage } from "@/features/navigation/backOfPage";
import { DeliveryLocationButton } from "@/features/location";
import CartOverlay from "@/features/cart/components/CartOverlay";
import CurrentOrders from "@/features/orders/components/CurrentOrders";
import { Messages } from "@/features/messages/Messages";
import SearchOverlay from "@/features/search/components/SearchOverlay";
import { useSearch } from "@/features/search/hooks/useSearch";
import { useMobileExitGuard } from "@repo/hooks";
import { useCurrentPathname, useIsTablet } from "@repo/app-ui";
import { useUIStore } from "@/store/uiStore";
import { openMessages } from "@repo/app-ui/chat";
import { useGoHome, useGoTab } from "@/hooks/useGoHome";
import { sileo, BackdropSource } from "@repo/app-ui";

/** A page opened from a link has Home underneath. */
export const unstable_settings = { initialRouteName: "(tabs)" };

const isMainTab = (pathname: string) =>
  pathname === "/home" ||
  pathname === "/" ||
  pathname === "/profile" ||
  pathname.startsWith("/order-history") ||
  pathname.startsWith("/current-orders") ||
  pathname.startsWith("/favorites");

/**
 * Tells the shell which of its pages is on top, and does what goes by the real address. Checkout lies over the shell as
 * a whole: that stays as it was, for rendering it held up both the way there and the way back.
 */
function ShellRoute({ hasList, onChange }: { hasList: boolean; onChange: (pathname: string) => void }) {
  const pathname = useCurrentPathname();
  useLayoutEffect(() => {
    if (pathname === "/checkout") return;
    onChange(pathname);
  }, [pathname, onChange]);

  const isHomeList = hasList && (pathname === "/home" || pathname === "/");
  useMobileExitGuard(isMainTab(pathname) && !isHomeList, () =>
    sileo.warning({ title: "Press back again to exit", duration: 2000 }),
  );
  return null;
}

/** Leads to the current orders of a phone from anywhere, see `openOrders`. */
function OrdersAsked() {
  const goTab = useGoTab();
  const asked = useUIStore((s) => s.ordersAsked);
  const seen = useRef(asked);
  useEffect(() => {
    if (seen.current === asked) return;
    seen.current = asked;
    goTab("/current-orders");
  }, [asked, goTab]);
  return null;
}

/**
 * Authenticated shell shared by every "normal" customer page (web: `(protected)/(normal)/layout.tsx`).
 * Owns the floating header, bottom navigation and the global overlays (cart, orders, search, location).
 */
export default function NormalLayout() {
  const [pathname, setPathname] = useState("/home");
  const router = useRouter();
  const goHome = useGoHome();
  const isTablet = useIsTablet();

  const isRecommendedMode = useUIStore((s) => s.isRecommendedMode);
  const setRecommendedMode = useUIStore((s) => s.setRecommendedMode);
  const isHeaderVisible = useUIStore((s) => s.isHeaderVisible);
  const setHeaderVisible = useUIStore((s) => s.setHeaderVisible);
  const setBottomNavVisible = useUIStore((s) => s.setBottomNavVisible);
  const ordersOpen = useUIStore((s) => s.isOrdersDrawerOpen);
  const setOrdersDrawerOpen = useUIStore((s) => s.setOrdersDrawerOpen);
  const cartOpen = useUIStore((s) => s.isCartOpen);
  const setCartOpen = useUIStore((s) => s.setCartOpen);
  const setSearchOpen = useUIStore((s) => s.setSearchOpen);
  const setMenuOpen = useUIStore((s) => s.setMenuOpen);

  const { isSearchMode, clearSearch, performSearch, isSearching, searchQuery, filters } = useSearch();

  const isHome = pathname === "/home" || pathname === "/";
  const isProfile = pathname.startsWith("/profile");

  // Both live on Home only (web: `/home?q=`). They are kept while a restaurant opened from the results is on
  // top, so that going back shows the same list.
  const effectiveSearchMode = isHome && (isSearchMode || isRecommendedMode);
  /** A page that lies on top of the tabs. */
  const isTabCovered = coverOf(pathname) !== null;

  // Web `StatusBarHandler`: the bar is only dark over the Home photo
  const isMainOverlayOpen = cartOpen || ordersOpen;
  const isDarkStatusBar = isHome && !effectiveSearchMode && !isMainOverlayOpen;

  // Close every drawer/overlay and restore chrome when navigating to a new page
  useEffect(() => {
    const { reopenOrders, setReopenOrders } = useUIStore.getState();
    setOrdersDrawerOpen(reopenOrders);
    setReopenOrders(false);
    setCartOpen(false);
    setMenuOpen(false);
    setSearchOpen(false);
    setHeaderVisible(true);
    setBottomNavVisible(true);
  }, [pathname, setOrdersDrawerOpen, setCartOpen, setMenuOpen, setSearchOpen, setHeaderVisible, setBottomNavVisible]);

  // Search mode closes the search overlay
  useEffect(() => {
    if (isSearchMode) setSearchOpen(false);
  }, [isSearchMode, setSearchOpen]);

  // Stable, for the overlays below are memoized
  const openOrders = useCallback(() => setOrdersDrawerOpen(true), [setOrdersDrawerOpen]);
  const closeOrders = useCallback(() => setOrdersDrawerOpen(false), [setOrdersDrawerOpen]);
  const openCart = useCallback(() => setCartOpen(true), [setCartOpen]);
  const closeCart = useCallback(() => setCartOpen(false), [setCartOpen]);
  const openSearch = useCallback(() => setSearchOpen(true), [setSearchOpen]);
  const closeSearch = useCallback(() => setSearchOpen(false), [setSearchOpen]);
  const openMenu = useCallback(() => setMenuOpen(true), [setMenuOpen]);
  const showMessages = useCallback(() => openMessages(), []);
  const goBack = useCallback(() => (router.canGoBack() ? router.back() : goHome()), [router, goHome]);
  const leavePage = useCallback(() => (backOfPage.current ?? goBack)(), [goBack]);
  const leaveResults = useCallback(() => {
    clearSearch();
    setRecommendedMode(false);
  }, [clearSearch, setRecommendedMode]);

  const handleLogoPress = useCallback(() => {
    if (isHome && !isSearchMode && !isRecommendedMode) return;
    leaveResults();
    if (!isHome) goHome();
  }, [isHome, isSearchMode, isRecommendedMode, leaveResults, goHome]);

  // Kept while a restaurant opened from the list lies on top, so that the way back shows the same bar
  const hasList = isSearchMode || isRecommendedMode;
  useLayoutEffect(() => headerLook.setIsList(hasList), [hasList]);
  const pressLogo = useRef(handleLogoPress);
  pressLogo.current = handleLogoPress;
  const leaveList = useRef(leaveResults);
  leaveList.current = leaveResults;
  const barActions = useMemo<BarActions>(
    () => ({
      onMenuPress: openMenu,
      onBackPress: leavePage,
      onLeaveList: () => leaveList.current(),
      onLogoPress: () => pressLogo.current(),
      onOrdersPress: openOrders,
      onMessagesPress: showMessages,
      onSearchPress: openSearch,
      onCartPress: openCart,
    }),
    [openMenu, leavePage, openOrders, showMessages, openSearch, openCart],
  );

  const phoneBars = (
    <>
      <HeaderFade tab="home" isHidden={isTabCovered || !effectiveSearchMode} />
      <HeaderFade tab="profile" isHidden={isTabCovered} />
      <HomeHeader
        tab="home"
        isActive={isHome}
        isCovered={isTabCovered}
        isAway={isSearchMode || isRecommendedMode}
        onSearchPress={openSearch}
        onCartPress={openCart}
        onMessagesPress={showMessages}
        onLogoPress={handleLogoPress}
      />
      {/* White page, so grey buttons and dark text */}
      <HomeHeader
        tab="profile"
        isActive={isProfile}
        isCovered={isTabCovered}
        hideSearchIcon
        onCartPress={openCart}
        onMessagesPress={showMessages}
        onLogoPress={handleLogoPress}
      />

      {/* Always mounted: building it again slowed down every way back to a tab */}
      <BottomNav pathname={pathname} hidden={isTabCovered || effectiveSearchMode} />
      <Messages />
      <OrdersAsked />
    </>
  );

  return (
    <View className="flex-1 bg-[#F7F7F7]">
      <StatusBar style={isDarkStatusBar ? "light" : "dark"} animated />
      <BackdropSource>
        <BarActionsContext.Provider value={barActions}>
          <Stack
            screenOptions={{ headerShown: false, animation: "fade", contentStyle: { backgroundColor: "#F7F7F7" } }}
          />
        </BarActionsContext.Provider>
      </BackdropSource>

      {/* Everything the bottom bar leads to is in the menu of a tablet, which leaves all of the height to the pages */}
      {isTablet ? <TabletMenu onHome={handleLogoPress} /> : phoneBars}

      <CartOverlay open={cartOpen} onClose={closeCart} />
      {isTablet ? <CurrentOrders open={ordersOpen} onClose={closeOrders} /> : null}
      <SearchOverlay
        onClose={closeSearch}
        onSearch={performSearch}
        isSearchMode={effectiveSearchMode}
        isSearchBarCompact={!isHeaderVisible && effectiveSearchMode}
        isSearching={isSearching}
        searchQuery={searchQuery}
        activeFilters={filters}
        onReturnHome={leaveResults}
        onOpenCart={openCart}
      />
      <DeliveryLocationButton variant="listener" />
      <ShellRoute hasList={hasList} onChange={setPathname} />
    </View>
  );
}
