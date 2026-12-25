import React, { createContext, memo, useContext, useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { BackHandler, Modal, Pressable, StyleSheet, View, useWindowDimensions, type StyleProp, type ViewStyle } from "react-native";
import Animated, {
  Easing,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import {
  overlayStore,
  useHasOverlayHost,
  useIsActiveOverlayHost,
  useIsCovered,
  useOverlayEntries,
  type OverlayAnimation,
  type OverlayEntry,
} from "./overlayStore";

const OverlayClosingContext = createContext(false);

/** `true` khi lớp phủ chứa component này đang chạy animation đóng. */
export const useOverlayClosing = () => useContext(OverlayClosingContext);

const OverlayMovingContext = createContext(false);

/** `true` khi lớp phủ kín màn hình đang trượt: mọi thứ bên trong nên đứng yên để không phải vẽ lại từng khung hình. */
export const useOverlayMoving = () => useContext(OverlayMovingContext);

/** Lớp phủ `panel`: panel tự trượt ra bằng đúng spring lúc vào. */
const OverlayPanelContext = createContext(false);

interface OverlayProps {
  visible: boolean;
  onRequestClose?: () => void;
  animationType?: OverlayAnimation;
  /** Dựng sẵn nội dung ở nền khi chưa mở, dùng cho lớp phủ nặng hay được mở. */
  keepMounted?: boolean;
  /** Nội dung che kín cả màn hình: trang bên dưới (trong `OverlayBackground`) ngừng vẽ khi đã mở xong. */
  opaque?: boolean;
  children?: ReactNode;
}

/**
 * Lớp phủ toàn màn hình, vẽ ngay trong cây React của app (giống `fixed inset-0` + `AnimatePresence`
 * của web) thay cho RN `Modal`.
 *
 * RN `Modal` mở một cửa sổ Android riêng: trên New Architecture nội dung của nó có lúc không được vẽ
 * (bảng trống chặn hết thao tác), không có animation đóng và luôn che toast / hiệu ứng bay vào giỏ.
 *
 * Nội dung được render ở `OverlayHost`, nên context phải đến từ các provider bao quanh host đó.
 */
export function Overlay({
  visible,
  onRequestClose,
  animationType = "fade",
  keepMounted = false,
  opaque = false,
  children,
}: OverlayProps) {
  const id = useId();
  const hasHost = useHasOverlayHost();

  // Đẩy nội dung mới nhất sang host sau mỗi lần render.
  useLayoutEffect(() => {
    if (!hasHost) return;
    if (visible || keepMounted) {
      overlayStore.upsert({ id, visible, animation: animationType, children, onRequestClose, keepMounted, opaque });
    } else overlayStore.close(id);
  });

  useLayoutEffect(() => () => overlayStore.dispose(id), [id]);

  // App chưa gắn `OverlayHost` (driver, restaurant) vẫn dùng Modal như cũ.
  if (!hasHost) {
    return (
      <Modal visible={visible} transparent animationType={animationType === "panel" ? "fade" : animationType} onRequestClose={onRequestClose} statusBarTranslucent>
        {children}
      </Modal>
    );
  }
  return null;
}

/**
 * Nơi vẽ các lớp phủ. Đặt `<OverlayHost root />` ở root layout (phía trên navigation, dưới toast) và `<OverlayHost />` ở layout nào có provider riêng
 * mà lớp phủ cần dùng (vd. socket của khu vực đã đăng nhập): host trong cùng sẽ được dùng.
 */
export function OverlayHost({ root = false }: { root?: boolean }) {
  const entries = useOverlayEntries();
  const hostId = useId();
  const isActive = useIsActiveOverlayHost(hostId);
  useLayoutEffect(() => overlayStore.registerHost(hostId, root), [hostId, root]);

  if (!isActive || entries.length === 0) return null;
  return (
    <View style={styles.host} pointerEvents="box-none">
      {entries.map((entry) => (
        <OverlayItem key={entry.id} entry={entry} />
      ))}
    </View>
  );
}

/** Bọc phần điều hướng: không vẽ gì khi có lớp phủ `opaque` che kín, để lớp phủ chạy mượt hơn. */
export function OverlayBackground({ children }: { children: ReactNode }) {
  const isCovered = useIsCovered();
  return <View style={[styles.background, isCovered && styles.hidden]}>{children}</View>;
}

const ENTER = { duration: 260, easing: Easing.out(Easing.cubic) };
/** `panel`: the content moves by itself, this only waits for its spring to come to rest. */
const PANEL_EXIT_MS = 650;
const EXIT = { duration: 240, easing: Easing.inOut(Easing.cubic) };

const OverlayItem = memo(function OverlayItem({ entry }: { entry: OverlayEntry }) {
  const { id, visible, animation, opaque, children } = entry;
  const { height } = useWindowDimensions();
  const progress = useSharedValue(animation === "none" && visible ? 1 : 0);
  const wasOpened = useRef(false);
  const [settledVisible, setSettledVisible] = useState(false);
  const isMoving = opaque === true && animation !== "none" && visible !== settledVisible;

  const onRequestClose = useRef(entry.onRequestClose);
  onRequestClose.current = entry.onRequestClose;

  useEffect(() => {
    if (visible) {
      wasOpened.current = true;
      if (animation === "none" || animation === "panel") progress.value = 1;
      else {
        progress.value = withTiming(1, ENTER, (finished) => {
          if (!finished || !opaque) return;
          runOnJS(overlayStore.setCovered)(id, true);
          runOnJS(setSettledVisible)(true);
        });
      }
      return;
    }
    // Lớp phủ `keepMounted` được dựng sẵn, chưa mở lần nào
    if (!wasOpened.current) return;
    overlayStore.setCovered(id, false);
    if (animation === "none") {
      progress.value = 0;
      overlayStore.remove(id);
      return;
    }
    const onExit = (finished?: boolean) => {
      "worklet";
      if (!finished) return;
      runOnJS(overlayStore.remove)(id);
      runOnJS(setSettledVisible)(false);
    };
    progress.value =
      animation === "panel" ? withDelay(PANEL_EXIT_MS, withTiming(0, { duration: 0 }, onExit)) : withTiming(0, EXIT, onExit);
  }, [visible, animation, opaque, id, progress]);
  useEffect(() => () => overlayStore.setCovered(id, false), [id]);

  // Nút back của Android: listener đăng ký sau cùng chạy trước, nên lớp phủ trên cùng đóng trước.
  useEffect(() => {
    if (!visible) return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      onRequestClose.current?.();
      return true;
    });
    return () => sub.remove();
  }, [visible]);

  const style = useAnimatedStyle(() =>
    animation === "slide"
      ? { opacity: progress.value > 0 ? 1 : 0, transform: [{ translateY: (1 - progress.value) * height }] }
      : { opacity: progress.value, transform: [{ translateY: 0 }] }
  );

  return (
    <Animated.View
      style={[StyleSheet.absoluteFill, style]}
      pointerEvents={visible ? "auto" : "none"}
      // Bóng đổ rất tốn GPU: vẽ một lần thành ảnh rồi chỉ di chuyển ảnh đó
      renderToHardwareTextureAndroid={isMoving}
    >
      <OverlayClosingContext.Provider value={!visible}>
        <OverlayPanelContext.Provider value={animation === "panel"}>
          <OverlayMovingContext.Provider value={isMoving}>{children}</OverlayMovingContext.Provider>
        </OverlayPanelContext.Provider>
      </OverlayClosingContext.Provider>
    </Animated.View>
  );
});

/** Nền tối của lớp phủ `panel`: mờ dần riêng, không phụ thuộc quãng trượt của panel. */
export function OverlayBackdrop({ className, onPress }: { className?: string; onPress?: () => void }) {
  const closing = useOverlayClosing();
  const opacity = useSharedValue(0);
  useEffect(() => {
    opacity.value = withTiming(closing ? 0 : 1, { duration: 250, easing: Easing.out(Easing.ease) });
  }, [closing, opacity]);
  const animated = useAnimatedStyle(() => ({ opacity: opacity.value }));
  return (
    <Animated.View style={[StyleSheet.absoluteFill, animated]}>
      <Pressable className={`flex-1 ${className ?? ""}`} onPress={onPress} />
    </Animated.View>
  );
}

interface OverlayPanelProps {
  /** Hướng trượt: `bottom` cho sheet, `right` cho drawer. */
  from?: "bottom" | "right";
  /** Quãng trượt (px); nên lớn hơn kích thước panel. */
  distance?: number;
  damping?: number;
  stiffness?: number;
  /** Độ mờ khi ở ngoài màn hình. */
  fadeFrom?: number;
  className?: string;
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
}

/** Panel trượt vào bằng spring và trượt ra khi lớp phủ đóng (web: `initial/exit={{ y: "100%" }}`). */
export function OverlayPanel({
  from = "bottom",
  distance = 700,
  damping = 20,
  stiffness = 100,
  fadeFrom = 1,
  className,
  style,
  children,
}: OverlayPanelProps) {
  const closing = useOverlayClosing();
  const isPanel = useContext(OverlayPanelContext);
  const offset = useSharedValue(distance);

  useEffect(() => {
    const spring = { damping, stiffness, overshootClamping: true };
    if (!closing) offset.value = withSpring(0, spring);
    else offset.value = isPanel ? withSpring(distance, spring) : withTiming(distance, EXIT);
  }, [closing, distance, damping, stiffness, isPanel, offset]);

  const animated = useAnimatedStyle(() => ({
    opacity: 1 - (1 - fadeFrom) * Math.min(1, offset.value / distance),
    transform: from === "right" ? [{ translateX: offset.value }] : [{ translateY: offset.value }],
  }));

  return (
    <Animated.View className={className} style={[style, animated]}>
      {children}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  background: { flex: 1 },
  hidden: { opacity: 0 },
  host: { ...StyleSheet.absoluteFillObject, zIndex: 9000 },
});
