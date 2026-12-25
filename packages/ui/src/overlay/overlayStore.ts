import { useSyncExternalStore, type ReactNode } from "react";

/** `page`: một trang dựng sẵn, hiện dần và nhích vào từ bên phải. */
export type OverlayAnimation = "fade" | "slide" | "page" | "panel" | "none";

export interface OverlayEntry {
  id: string;
  name: string;
  visible: boolean;
  animation: OverlayAnimation;
  children: ReactNode;
  onRequestClose?: () => void;
  /** Vẫn giữ nội dung (ẩn) sau khi đóng, để lần mở sau hiện ngay. */
  keepMounted?: boolean;
  /** Che kín cả màn hình: mở xong thì trang bên dưới ngừng vẽ. */
  opaque?: boolean;
}

interface OverlayState {
  /** Các host đang gắn, trong cùng ở cuối; chỉ host cuối cùng vẽ lớp phủ. */
  hosts: string[];
  entries: OverlayEntry[];
  /** Lớp phủ đang che kín màn hình (đã chạy xong animation mở). */
  coveredBy: string | null;
  /** Các lớp phủ đang trượt vào hoặc ra. */
  moving: string[];
}

let state: OverlayState = { hosts: [], entries: [], coveredBy: null, moving: [] };
const listeners = new Set<() => void>();

const setState = (patch: Partial<OverlayState>) => {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export const useOverlayEntries = () => useSyncExternalStore(subscribe, () => state.entries);
/** Tên của lớp phủ đang che kín màn hình, hoặc chuỗi rỗng. */
export const useCoveredBy = () =>
  useSyncExternalStore(subscribe, () => state.entries.find((e) => e.id === state.coveredBy)?.name ?? "");
export const useIsOverlayMoving = () => useSyncExternalStore(subscribe, () => state.moving.length > 0);
/** Có lớp phủ khác, ngoài lớp mang tên `name`, đang mở. */
export const useIsOtherOverlayOpen = (name: string) =>
  useSyncExternalStore(subscribe, () => state.entries.some((e) => e.visible && e.name !== name));
export const useHasOverlayHost = () => useSyncExternalStore(subscribe, () => state.hosts.length > 0);
export const useIsActiveOverlayHost = (id: string) =>
  useSyncExternalStore(subscribe, () => state.hosts[state.hosts.length - 1] === id);

export const overlayStore = {
  /** Trả về hàm huỷ đăng ký. */
  registerHost(id: string, isRoot: boolean) {
    // Effect của con chạy trước cha, nên không thể dựa vào thứ tự đăng ký: host gốc luôn nằm dưới cùng.
    setState({ hosts: isRoot ? [id, ...state.hosts] : [...state.hosts, id] });
    return () => setState({ hosts: state.hosts.filter((h) => h !== id) });
  },

  upsert(entry: OverlayEntry) {
    const i = state.entries.findIndex((e) => e.id === entry.id);
    if (i === -1) return setState({ entries: [...state.entries, entry] });
    // Mở khi có lớp phủ khác đang hiện ở trên: đưa lên trên cùng. Không có thì để yên, vì đổi thứ tự làm Android gỡ cả
    // lớp phủ ra gắn lại, ngay giữa lúc nó đang trượt.
    const isUnder = state.entries.slice(i + 1).some((e) => e.visible || state.moving.includes(e.id));
    if (entry.visible && !state.entries[i].visible && isUnder) {
      return setState({ entries: [...state.entries.filter((e) => e.id !== entry.id), entry] });
    }
    const entries = state.entries.slice();
    entries[i] = entry;
    setState({ entries });
  },

  /** Bắt đầu animation đóng; giữ nguyên nội dung cuối cùng cho tới khi đóng xong. */
  close(id: string) {
    if (!state.entries.some((e) => e.id === id && e.visible)) return;
    setState({ entries: state.entries.map((e) => (e.id === id ? { ...e, visible: false } : e)) });
  },

  /** Chỉ gỡ khi vẫn đang đóng (tránh gỡ nhầm lớp phủ vừa được mở lại). */
  remove(id: string) {
    setState({ entries: state.entries.filter((e) => e.id !== id || e.visible || e.keepMounted) });
  },

  /** Component mở lớp phủ đã unmount: đóng rồi gỡ hẳn, kể cả lớp phủ `keepMounted`. */
  dispose(id: string) {
    const entry = state.entries.find((e) => e.id === id);
    if (!entry) return;
    const isHidden = entry.keepMounted && !entry.visible;
    setState({
      entries: isHidden
        ? state.entries.filter((e) => e.id !== id)
        : state.entries.map((e) => (e.id === id ? { ...e, visible: false, keepMounted: false } : e)),
    });
  },

  setMoving(id: string, isMoving: boolean) {
    if (state.moving.includes(id) === isMoving) return;
    setState({ moving: isMoving ? [...state.moving, id] : state.moving.filter((m) => m !== id) });
  },

  setCovered(id: string, isCovered: boolean) {
    if (isCovered) {
      if (state.entries.some((e) => e.id === id && e.visible)) setState({ coveredBy: id });
    } else if (state.coveredBy === id) setState({ coveredBy: null });
  },
};
