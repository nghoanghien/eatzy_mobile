import { useSyncExternalStore, type ReactNode } from "react";

export type OverlayAnimation = "fade" | "slide" | "none";

export interface OverlayEntry {
  id: string;
  visible: boolean;
  animation: OverlayAnimation;
  children: ReactNode;
  onRequestClose?: () => void;
}

interface OverlayState {
  /** Các host đang gắn, trong cùng ở cuối; chỉ host cuối cùng vẽ lớp phủ. */
  hosts: string[];
  entries: OverlayEntry[];
}

let state: OverlayState = { hosts: [], entries: [] };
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
    // Mở lại khi đang đóng dở: đưa lên trên cùng.
    if (!state.entries[i].visible) {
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
    setState({ entries: state.entries.filter((e) => e.id !== id || e.visible) });
  },
};
