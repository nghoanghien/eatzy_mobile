import React, {
  createContext,
  memo,
  useCallback,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ComponentType,
  type ReactNode,
} from "react";
import {
  Animated,
  BackHandler,
  Easing,
  Modal,
  Pressable,
  StyleSheet,
  View,
  useWindowDimensions,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import {
  overlayStore,
  useHasOverlayHost,
  useIsActiveOverlayHost,
  useIsCovered,
  useIsOverlayMoving,
  useOverlayEntries,
  type OverlayAnimation,
  type OverlayEntry,
} from "./overlayStore";

const OverlayClosingContext = createContext(false);

/** `true` khi lớp phủ chứa component này đang chạy animation đóng. */
export const useOverlayClosing = () => useContext(OverlayClosingContext);

const OverlayMovingContext = createContext(false);

/** `true` khi lớp phủ đang trượt: mọi thứ bên trong nên đứng yên để không phải vẽ lại từng khung hình. */
export const useOverlayMoving = () => useContext(OverlayMovingContext);

/** `true` khi lớp phủ đã mở xong và đứng yên: lúc này mới nên dựng phần nội dung nặng. */
export const useOverlaySettled = () => {
  const isClosing = useContext(OverlayClosingContext);
  const isMoving = useContext(OverlayMovingContext);
  return !isClosing && !isMoving;
};

/** `OverlayPanel` báo cho lớp phủ `panel` biết nó đã dừng ở trong (`true`) hay ở ngoài màn hình (`false`). */
const OverlayPanelContext = createContext<((isOpen: boolean) => void) | null>(null);

/** Dành cho nội dung tự chuyển động trong lớp phủ `panel` thay cho `OverlayPanel`: gọi khi đã dừng lại. */
export const useOverlayRest = () => useContext(OverlayPanelContext);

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

/**
 * Bọc phần điều hướng. Khi có lớp phủ `opaque` che kín thì không vẽ gì; khi lớp phủ đang trượt thì trang bên dưới được
 * vẽ một lần thành ảnh, để mỗi khung hình chỉ còn phải vẽ lớp phủ.
 */
export function OverlayBackground({ children }: { children: ReactNode }) {
  const isCovered = useIsCovered();
  const isOverlayMoving = useIsOverlayMoving();
  return (
    <View
      style={[styles.background, isCovered && styles.hidden]}
      renderToHardwareTextureAndroid={isOverlayMoving && !isCovered}
    >
      {children}
    </View>
  );
}

export interface OverlayTransitionProps {
  isOpen: boolean;
  /** Trượt từ mép nào, đúng bằng kích thước của phần tử con, hoặc chỉ mờ dần. */
  kind: "bottom" | "right" | "fade";
  /** Độ mờ khi đóng. */
  closedOpacity: number;
  stiffness?: number;
  damping?: number;
  /** Mili giây; không có thì chạy bằng spring. */
  duration?: number;
  /** Đã mở hoặc đóng xong. */
  onRest?: (isOpen: boolean) => void;
  /** Đúng một phần tử con. */
  children: ReactNode;
}

let NativeTransition: ComponentType<OverlayTransitionProps> | null = null;

/** App có view native riêng cho chuyển động thì gọi một lần lúc khởi động; không có thì dùng `Animated`. */
export function configureOverlayTransition(component: ComponentType<OverlayTransitionProps> | null) {
  NativeTransition = component;
}

function AnimatedTransition({
  isOpen,
  kind,
  closedOpacity,
  stiffness = 100,
  damping = 20,
  duration,
  onRest,
  children,
}: OverlayTransitionProps) {
  const window = useWindowDimensions();
  const [progress] = useState(() => new Animated.Value(0));
  const wasOpen = useRef(false);
  const rest = useRef(onRest);
  rest.current = onRest;

  useEffect(() => {
    if (isOpen === wasOpen.current) return;
    wasOpen.current = isOpen;
    const config = { toValue: isOpen ? 1 : 0, useNativeDriver: true };
    const animation = duration
      ? Animated.timing(progress, { ...config, duration, easing: Easing.out(Easing.cubic) })
      : Animated.spring(progress, { ...config, stiffness, damping, mass: 1, overshootClamping: true });
    // React Native báo "đã xong" trước khi phía JS nhận vị trí cuối
    animation.start(({ finished }) => finished && queueMicrotask(() => rest.current?.(isOpen)));
  }, [damping, duration, isOpen, progress, stiffness]);

  const style = useMemo(() => {
    const between = (closed: number, open: number) =>
      progress.interpolate({ inputRange: [0, 1], outputRange: [closed, open] });
    return {
      opacity: between(closedOpacity, 1),
      transform: [
        { translateX: between(kind === "right" ? window.width : 0, 0) },
        { translateY: between(kind === "bottom" ? window.height : 0, 0) },
      ],
    };
  }, [closedOpacity, kind, progress, window.height, window.width]);

  return (
    <Animated.View style={[styles.transition, style]} pointerEvents="box-none">
      {children}
    </Animated.View>
  );
}

function Transition(props: OverlayTransitionProps) {
  return NativeTransition ? <NativeTransition {...props} /> : <AnimatedTransition {...props} />;
}

const FADE_MS = 250;
/** `panel`: gỡ lớp phủ dù panel không báo đã trượt ra xong. */
const PANEL_EXIT_LIMIT_MS = 1500;

const OverlayItem = memo(function OverlayItem({ entry }: { entry: OverlayEntry }) {
  const { id, visible, animation, opaque, children } = entry;
  const wasOpened = useRef(false);
  const [settledVisible, setSettledVisible] = useState(false);
  const isMoving = animation !== "none" && visible !== settledVisible;

  const onRequestClose = useRef(entry.onRequestClose);
  onRequestClose.current = entry.onRequestClose;
  const isVisible = useRef(visible);
  isVisible.current = visible;

  const settle = useCallback(
    (isOpen: boolean) => {
      if (isVisible.current !== isOpen) return;
      setSettledVisible(isOpen);
      if (isOpen) {
        if (opaque) overlayStore.setCovered(id, true);
      } else overlayStore.remove(id);
    },
    [id, opaque],
  );

  useEffect(() => {
    if (visible) wasOpened.current = true;
    // Lớp phủ `keepMounted` được dựng sẵn, chưa mở lần nào
    else if (!wasOpened.current) return;
    else overlayStore.setCovered(id, false);

    if (animation === "none") settle(visible);
    if (animation === "panel" && !visible) {
      const timer = setTimeout(() => settle(false), PANEL_EXIT_LIMIT_MS);
      return () => clearTimeout(timer);
    }
  }, [visible, animation, id, settle]);
  useEffect(() => () => overlayStore.setCovered(id, false), [id]);

  useEffect(() => {
    overlayStore.setMoving(id, isMoving);
    return () => overlayStore.setMoving(id, false);
  }, [id, isMoving]);

  // Nút back của Android: listener đăng ký sau cùng chạy trước, nên lớp phủ trên cùng đóng trước.
  useEffect(() => {
    if (!visible) return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      onRequestClose.current?.();
      return true;
    });
    return () => sub.remove();
  }, [visible]);

  const content = (
    <View
      style={StyleSheet.absoluteFill}
      pointerEvents={visible ? "auto" : "none"}
      accessibilityElementsHidden={!visible}
      importantForAccessibility={visible ? "auto" : "no-hide-descendants"}
    >
      <OverlayClosingContext.Provider value={!visible}>
        <OverlayPanelContext.Provider value={animation === "panel" ? settle : null}>
          <OverlayMovingContext.Provider value={isMoving}>{children}</OverlayMovingContext.Provider>
        </OverlayPanelContext.Provider>
      </OverlayClosingContext.Provider>
    </View>
  );
  // `panel`: nền và panel bên trong tự chuyển động
  if (animation === "panel" || animation === "none") return content;
  const isSlide = animation === "slide";
  return (
    <Transition
      isOpen={visible}
      kind={isSlide ? "bottom" : "fade"}
      closedOpacity={isSlide ? 1 : 0}
      duration={isSlide ? 260 : FADE_MS}
      onRest={settle}
    >
      {content}
    </Transition>
  );
});

/** Nội dung nặng chỉ hiện trong lúc trượt (khung chờ): giữ nguyên, không vẽ lại khi lớp phủ dừng. */
export const OverlayStill = ({ children }: { children: ReactNode }) => (
  <OverlayClosingContext.Provider value={false}>
    <OverlayMovingContext.Provider value={true}>{children}</OverlayMovingContext.Provider>
  </OverlayClosingContext.Provider>
);

/** Nền tối của lớp phủ `panel`: mờ dần riêng, không phụ thuộc quãng trượt của panel. */
export function OverlayBackdrop({ className, onPress }: { className?: string; onPress?: () => void }) {
  return (
    <Transition isOpen={!useOverlayClosing()} kind="fade" closedOpacity={0} duration={FADE_MS}>
      <Pressable className={`absolute inset-0 ${className ?? ""}`} onPress={onPress} />
    </Transition>
  );
}

interface OverlayPanelProps {
  /** Hướng trượt: `bottom` cho sheet, `right` cho drawer. */
  from?: "bottom" | "right";
  damping?: number;
  stiffness?: number;
  /** Độ mờ khi ở ngoài màn hình. */
  fadeFrom?: number;
  className?: string;
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
}

/**
 * Panel trượt vào và trượt ra bằng cùng một spring, trên đúng kích thước của nó (web: `initial/exit={{ y: "100%" }}`).
 * Lớp phủ chứa nó cần `animationType="panel"`.
 */
export function OverlayPanel({
  from = "bottom",
  damping = 20,
  stiffness = 100,
  fadeFrom = 1,
  className,
  style,
  children,
}: OverlayPanelProps) {
  const isClosing = useOverlayClosing();
  const onRest = useContext(OverlayPanelContext);
  return (
    <Transition
      isOpen={!isClosing}
      kind={from}
      closedOpacity={fadeFrom}
      stiffness={stiffness}
      damping={damping}
      onRest={onRest ?? undefined}
    >
      <View className={className} style={style}>
        {children}
      </View>
    </Transition>
  );
}

const styles = StyleSheet.create({
  background: { flex: 1 },
  hidden: { opacity: 0 },
  /** Sheet thấp hơn màn hình thì nằm sát đáy. */
  transition: { ...StyleSheet.absoluteFillObject, justifyContent: "flex-end" },
  host: { ...StyleSheet.absoluteFillObject, zIndex: 9000 },
});
