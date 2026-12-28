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
  useCoveredBy,
  useIsOverlayMoving,
  useOverlayEntries,
  type OverlayAnimation,
  type OverlayEntry,
} from "./overlayStore";
import { playUiSound } from "../utils/uiSound";

const OverlayClosingContext = createContext(false);

/** `true` khi lớp phủ chứa component này đang chạy animation đóng. */
export const useOverlayClosing = () => useContext(OverlayClosingContext);

const OverlayNameContext = createContext("");

/** Tên của lớp phủ chứa component này, dành cho nội dung tự chuyển động. */
export const useOverlayName = () => useContext(OverlayNameContext);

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

/** Đóng lớp phủ như khi bấm nút back. */
const OverlayRequestCloseContext = createContext<(() => void) | undefined>(undefined);

/** Dành cho nội dung tự chuyển động trong lớp phủ `panel` thay cho `OverlayPanel`: gọi khi đã dừng lại. */
export const useOverlayRest = () => useContext(OverlayPanelContext);

interface OverlayProps {
  visible: boolean;
  /** Tên dùng cho `tellOverlay`, lấy từ `useOverlayState`. */
  name?: string;
  onRequestClose?: () => void;
  animationType?: OverlayAnimation;
  /**
   * Dựng sẵn nội dung ở nền khi chưa mở, dùng cho lớp phủ nặng hay được mở. `false` là chưa tới lượt: nếu được mở trước
   * lúc đó thì từ đấy vẫn được giữ lại, không phải dựng lại từ đầu ở lần mở sau.
   */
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
  name,
  onRequestClose,
  animationType = "fade",
  keepMounted,
  opaque = false,
  children,
}: OverlayProps) {
  const id = useId();
  const hasHost = useHasOverlayHost();

  const heardAs = name ?? id;
  useEffect(() => {
    heard.set(heardAs, false);
    return () => void heard.delete(heardAs);
  }, [heardAs]);
  useEffect(() => hear(heardAs, visible), [heardAs, visible]);

  const wasOpened = useRef(false);
  if (visible && keepMounted !== undefined) wasOpened.current = true;
  const isKept = keepMounted || wasOpened.current;

  // Đẩy nội dung mới nhất sang host sau mỗi lần render.
  useLayoutEffect(() => {
    if (!hasHost) return;
    if (visible || isKept) {
      overlayStore.upsert({ id, name: name ?? id, visible, animation: animationType, children, onRequestClose, keepMounted: isKept, opaque });
    } else overlayStore.close(id);
  });

  useLayoutEffect(() => () => overlayStore.dispose(id), [id]);

  // App chưa gắn `OverlayHost` (driver, restaurant) vẫn dùng Modal như cũ.
  if (!hasHost) {
    return (
      <Modal visible={visible} transparent animationType={animationType === "panel" || animationType === "page" ? "fade" : animationType} onRequestClose={onRequestClose} statusBarTranslucent>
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
  const coveredBy = useCoveredBy();
  const isOverlayMoving = useIsOverlayMoving();
  const isTexture = isOverlayMoving && !coveredBy;
  if (NativeCoverable) {
    return (
      <NativeCoverable style={styles.background} coveredBy={coveredBy} renderToHardwareTextureAndroid={isTexture}>
        {children}
      </NativeCoverable>
    );
  }
  return (
    <View
      collapsable={false}
      style={[styles.background, !!coveredBy && styles.hidden]}
      renderToHardwareTextureAndroid={isTexture}
    >
      {children}
    </View>
  );
}

export interface OverlayTransitionProps {
  /** Tên của lớp phủ mà nó thuộc về, xem `tellOverlay`. */
  name?: string;
  isOpen: boolean;
  /** Trượt từ mép nào, đúng bằng kích thước của phần tử con, hoặc chỉ mờ dần. */
  kind: "bottom" | "right" | "fade";
  /** Độ mờ khi đóng. */
  closedOpacity: number;
  /** `fade`: khi đóng thì nằm lệch sang phải bao nhiêu. */
  shift?: number;
  stiffness?: number;
  damping?: number;
  /** Mili giây; không có thì chạy bằng spring. */
  duration?: number;
  /** Chuyển động ngay, không đợi các khung hình đều trở lại: cho phần tử nhỏ, vẽ nhanh. */
  isEager?: boolean;
  /** Đã mở hoặc đóng xong. */
  onRest?: (isOpen: boolean) => void;
  /** `bottom`: kéo xuống bằng ngón tay được, từ chỗ không cuộn hoặc từ danh sách đang ở trên cùng. */
  isPullable?: boolean;
  /** Đã kéo đủ xa; lúc này nó đang tự trượt ra. */
  onPullAway?: () => void;
  /** Đúng một phần tử con. */
  children: ReactNode;
}

export interface OverlayCoverableProps {
  /** Tên của lớp phủ đang che kín; rỗng thì hiện. Lớp phủ đó bắt đầu đóng là phải hiện lại ngay. */
  coveredBy: string;
  renderToHardwareTextureAndroid?: boolean;
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
}

let NativeTransition: ComponentType<OverlayTransitionProps> | null = null;
let NativeCoverable: ComponentType<OverlayCoverableProps> | null = null;
let tellNative: ((name: string, isOpen: boolean) => void) | null = null;

/** Các lớp phủ đang có và trạng thái đã phát tiếng: mỗi lần mở hay đóng chỉ kêu một lần, ngay lúc chạm. */
const heard = new Map<string, boolean>();

function hear(name: string, isOpen: boolean) {
  if (!heard.has(name) || heard.get(name) === isOpen) return;
  heard.set(name, isOpen);
  playUiSound(isOpen ? "open" : "close");
}

/** App có view native riêng cho chuyển động thì gọi một lần lúc khởi động; không có thì dùng `Animated`. */
export function configureOverlayTransition(native: {
  Transition: ComponentType<OverlayTransitionProps> | null;
  Coverable: ComponentType<OverlayCoverableProps> | null;
  tell: ((name: string, isOpen: boolean) => void) | null;
}) {
  NativeTransition = native.Transition;
  NativeCoverable = native.Coverable;
  tellNative = native.tell;
}

/**
 * Cho lớp phủ chạy ngay lúc chạm. React render xong mới báo cho view native, có khi mất hơn nửa giây; gọi hàm này ngay
 * trước khi đổi state, và chỉ khi state chắc chắn sẽ đổi theo.
 */
export function tellOverlay(name: string, isOpen: boolean) {
  hear(name, isOpen);
  tellNative?.(name, isOpen);
}

/** `useState` cho lớp phủ: đổi giá trị là lớp phủ mang tên `name` chạy ngay. */
export function useOverlayState() {
  const name = useId();
  const [isOpen, setState] = useState(false);
  const setIsOpen = useCallback(
    (next: boolean) => {
      tellOverlay(name, next);
      setState(next);
    },
    [name],
  );
  return { name, isOpen, setIsOpen };
}

function AnimatedTransition({
  isOpen,
  kind,
  closedOpacity,
  shift = 0,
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
        { translateX: between(kind === "right" ? window.width : shift, 0) },
        { translateY: between(kind === "bottom" ? window.height : 0, 0) },
      ],
    };
  }, [closedOpacity, kind, progress, shift, window.height, window.width]);

  return (
    <Animated.View style={[styles.transition, style]} pointerEvents="box-none">
      {children}
    </Animated.View>
  );
}

/** Slides or fades its child in and out, without React taking part in the way. */
export function Transition(props: OverlayTransitionProps) {
  return NativeTransition ? <NativeTransition {...props} /> : <AnimatedTransition {...props} />;
}

const FADE_MS = 250;
/** `panel`: gỡ lớp phủ dù panel không báo đã trượt ra xong. */
const PANEL_EXIT_LIMIT_MS = 1500;

const OverlayItem = memo(function OverlayItem({ entry }: { entry: OverlayEntry }) {
  const { id, name, visible, animation, opaque, children } = entry;
  const wasOpened = useRef(false);
  const [settledVisible, setSettledVisible] = useState(false);
  const isMoving = animation !== "none" && visible !== settledVisible;

  const onRequestClose = useRef(entry.onRequestClose);
  onRequestClose.current = entry.onRequestClose;
  const isVisible = useRef(visible);
  isVisible.current = visible;

  const requestClose = useCallback(() => onRequestClose.current?.(), []);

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
    // `collapsable`: không có thì React Native lúc gộp lúc tách view này theo `visible`, mỗi lần đều gỡ cả nội dung ra
    // gắn lại
    <View
      collapsable={false}
      style={StyleSheet.absoluteFill}
      pointerEvents={visible ? "auto" : "none"}
      accessibilityElementsHidden={!visible}
      importantForAccessibility={visible ? "auto" : "no-hide-descendants"}
    >
      <OverlayNameContext.Provider value={name}>
        <OverlayClosingContext.Provider value={!visible}>
          <OverlayPanelContext.Provider value={animation === "panel" ? settle : null}>
            <OverlayRequestCloseContext.Provider value={requestClose}>
              <OverlayMovingContext.Provider value={isMoving}>{children}</OverlayMovingContext.Provider>
            </OverlayRequestCloseContext.Provider>
          </OverlayPanelContext.Provider>
        </OverlayClosingContext.Provider>
      </OverlayNameContext.Provider>
    </View>
  );
  // `panel`: nền và panel bên trong tự chuyển động
  if (animation === "panel" || animation === "none") return content;
  const isSlide = animation === "slide";
  const isPage = animation === "page";
  return (
    <Transition
      name={name}
      isOpen={visible}
      kind={isSlide ? "bottom" : "fade"}
      closedOpacity={isSlide ? 1 : 0}
      shift={isPage ? 30 : 0}
      isEager={isPage}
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

interface OverlayBackdropProps {
  /** Tên riêng cho `tellOverlay`, khi nền cần hiện trước panel. */
  name?: string;
  className?: string;
  onPress?: () => void;
}

/** Nền tối của lớp phủ `panel`: mờ dần riêng, không phụ thuộc quãng trượt của panel. */
export function OverlayBackdrop({ name, className, onPress }: OverlayBackdropProps) {
  const overlayName = useOverlayName();
  return (
    <Transition name={name ?? overlayName} isOpen={!useOverlayClosing()} kind="fade" closedOpacity={0} duration={FADE_MS}>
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
  /** Kéo xuống bằng ngón tay để đóng. */
  isPullable?: boolean;
  /** `box-none`: phần trống quanh nội dung vẫn để nền bên dưới nhận chạm. */
  pointerEvents?: "auto" | "box-none";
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
  isPullable,
  pointerEvents,
  className,
  style,
  children,
}: OverlayPanelProps) {
  const name = useOverlayName();
  const isClosing = useOverlayClosing();
  const onRest = useContext(OverlayPanelContext);
  const requestClose = useContext(OverlayRequestCloseContext);
  return (
    <Transition
      name={name}
      isOpen={!isClosing}
      kind={from}
      closedOpacity={fadeFrom}
      stiffness={stiffness}
      damping={damping}
      onRest={onRest ?? undefined}
      isPullable={isPullable}
      onPullAway={requestClose}
    >
      {/* View native đo đúng phần tử này: không có nền thì React Native gộp nó mất, panel trượt không đủ xa */}
      <View collapsable={false} className={className} style={style} pointerEvents={pointerEvents}>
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
