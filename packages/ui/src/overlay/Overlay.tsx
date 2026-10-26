import React, { createContext, memo, useContext, useEffect, useId, useLayoutEffect, useRef, type ReactNode } from "react";
import { BackHandler, Modal, StyleSheet, View, useWindowDimensions, type StyleProp, type ViewStyle } from "react-native";
import Animated, {
  Easing,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import {
  overlayStore,
  useHasOverlayHost,
  useIsActiveOverlayHost,
  useOverlayEntries,
  type OverlayAnimation,
  type OverlayEntry,
} from "./overlayStore";

const OverlayClosingContext = createContext(false);

/** `true` khi lớp phủ chứa component này đang chạy animation đóng. */
export const useOverlayClosing = () => useContext(OverlayClosingContext);

interface OverlayProps {
  visible: boolean;
  onRequestClose?: () => void;
  animationType?: OverlayAnimation;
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
export function Overlay({ visible, onRequestClose, animationType = "fade", children }: OverlayProps) {
  const id = useId();
  const hasHost = useHasOverlayHost();

  // Đẩy nội dung mới nhất sang host sau mỗi lần render.
  useLayoutEffect(() => {
    if (!hasHost) return;
    if (visible) overlayStore.upsert({ id, visible: true, animation: animationType, children, onRequestClose });
    else overlayStore.close(id);
  });

  useLayoutEffect(() => () => overlayStore.close(id), [id]);

  // App chưa gắn `OverlayHost` (driver, restaurant) vẫn dùng Modal như cũ.
  if (!hasHost) {
    return (
      <Modal visible={visible} transparent animationType={animationType} onRequestClose={onRequestClose} statusBarTranslucent>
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

const ENTER = { duration: 260, easing: Easing.out(Easing.cubic) };
const EXIT = { duration: 240, easing: Easing.inOut(Easing.cubic) };

const OverlayItem = memo(function OverlayItem({ entry }: { entry: OverlayEntry }) {
  const { id, visible, animation, children } = entry;
  const { height } = useWindowDimensions();
  const progress = useSharedValue(animation === "none" ? 1 : 0);

  const onRequestClose = useRef(entry.onRequestClose);
  onRequestClose.current = entry.onRequestClose;

  useEffect(() => {
    if (visible) {
      progress.value = animation === "none" ? 1 : withTiming(1, ENTER);
      return;
    }
    if (animation === "none") {
      overlayStore.remove(id);
      return;
    }
    progress.value = withTiming(0, EXIT, (finished) => {
      if (finished) runOnJS(overlayStore.remove)(id);
    });
  }, [visible, animation, id, progress]);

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
      ? { opacity: 1, transform: [{ translateY: (1 - progress.value) * height }] }
      : { opacity: progress.value, transform: [{ translateY: 0 }] }
  );

  return (
    <Animated.View style={[StyleSheet.absoluteFill, style]} pointerEvents={visible ? "auto" : "none"}>
      <OverlayClosingContext.Provider value={!visible}>{children}</OverlayClosingContext.Provider>
    </Animated.View>
  );
});

interface OverlayPanelProps {
  /** Hướng trượt: `bottom` cho sheet, `right` cho drawer. */
  from?: "bottom" | "right";
  /** Quãng trượt (px); nên lớn hơn kích thước panel. */
  distance?: number;
  damping?: number;
  stiffness?: number;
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
  className,
  style,
  children,
}: OverlayPanelProps) {
  const closing = useOverlayClosing();
  const offset = useSharedValue(distance);

  useEffect(() => {
    offset.value = closing ? withTiming(distance, EXIT) : withSpring(0, { damping, stiffness, overshootClamping: true });
  }, [closing, distance, damping, stiffness, offset]);

  const animated = useAnimatedStyle(() => ({
    transform: from === "right" ? [{ translateX: offset.value }] : [{ translateY: offset.value }],
  }));

  return (
    <Animated.View className={className} style={[style, animated]}>
      {children}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  host: { ...StyleSheet.absoluteFillObject, zIndex: 9000 },
});
