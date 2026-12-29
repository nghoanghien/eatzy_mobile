import { AlertTriangle, Check, Info, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createPortal, flushSync } from "react-dom";
import type { Island, ToastKind } from "./messages";

interface Toast {
  id: number;
  kind: ToastKind;
  title?: string;
  description?: string;
  /** What `ToastRenderer` draws for this kind of news. */
  body: ReactNode;
  /** Milliseconds; `null` stays until it is swiped away. */
  duration: number | null;
}

const LOOK = {
  success: { color: "var(--primary)", Icon: Check },
  error: { color: "var(--danger)", Icon: X },
  warning: { color: "var(--warning)", Icon: AlertTriangle },
  info: { color: "#38bdf8", Icon: Info },
};

/** The corners of the system's own island when it is open. */
const RADIUS = 44;
const MAX_WIDTH = 408;
const DURATION_MS = 4500;
/** After a tap it stays a little longer. */
const LINGER_MS = 3000;
const SWIPE_PX = 24;
const TAP_LIMIT = 6;

const OPEN = { type: "spring", visualDuration: 0.42, bounce: 0.26 } as const;
/** Without a bounce: it would show below the real island. */
const CLOSE = { type: "spring", visualDuration: 0.32, bounce: 0, delay: 0.06 } as const;

let setToast: (toast: Toast | null) => void = () => {};
let setLift: (px: number) => void = () => {};
let timer: number | undefined;

function closeAfter(ms: number | null) {
  clearTimeout(timer);
  if (ms !== null) timer = window.setTimeout(islandToast.clear, ms);
}

let touched: { target: Element; x: number; y: number; isTap: boolean } | null = null;

export const islandToast = {
  show(toast: Omit<Toast, "duration"> & { duration?: number | null }) {
    touched = null;
    const duration = toast.duration === undefined ? DURATION_MS : toast.duration;
    // At once: the app asks where the toast is right after this
    flushSync(() => {
      setLift(0);
      setToast({ ...toast, duration });
    });
    closeAfter(duration);
  },

  clear() {
    clearTimeout(timer);
    touched = null;
    setLift(0);
    setToast(null);
  },

  touch(phase: "down" | "move" | "up" | "cancel", x: number, y: number) {
    if (phase === "down") {
      const target = document.elementFromPoint(x, y);
      if (!target) return;
      clearTimeout(timer);
      touched = { target, x, y, isTap: true };
      return;
    }
    if (!touched) return;
    const up = Math.max(0, touched.y - y);
    if (Math.hypot(x - touched.x, y - touched.y) > TAP_LIMIT) touched.isTap = false;
    if (phase === "move") return setLift(up);
    const { target, isTap } = touched;
    touched = null;
    if (phase === "up" && up > SWIPE_PX) return islandToast.clear();
    setLift(0);
    closeAfter(LINGER_MS);
    if (phase === "up" && isTap) target.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
  },
};

/** The news in the way of most pages of the app: what it is about, and a line on it. */
function Plain({ kind, title, description }: Toast) {
  const { color, Icon } = LOOK[kind];
  return (
    <div className="flex items-center gap-3 py-1 text-left">
      <motion.div
        initial={{ scale: 0.4 }}
        animate={{ scale: 1 }}
        transition={{ type: "spring", visualDuration: 0.4, bounce: 0.5, delay: 0.12 }}
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
        style={{ color, backgroundColor: `color-mix(in srgb, ${color} 22%, transparent)` }}
      >
        <Icon size={20} strokeWidth={2.8} />
      </motion.div>
      <div className="min-w-0 flex-1">
        {title ? (
          <div className="text-[15px] font-bold leading-tight" style={{ color }}>
            {title}
          </div>
        ) : null}
        {description ? (
          <div className="mt-0.5 text-[14px] font-medium leading-snug text-white/60">{description}</div>
        ) : null}
      </div>
    </div>
  );
}

/** Looks as if the island itself grew: a black shape that starts right behind it, and goes back there. */
export function IslandToaster({ island }: { island: Island }) {
  const [toast, set] = useState<Toast | null>(null);
  const [lift, setLifted] = useState(0);
  const [height, setHeight] = useState(0);
  const content = useRef<HTMLDivElement>(null);
  setToast = set;
  setLift = setLifted;

  useLayoutEffect(() => {
    // The size before any animation of what is inside
    if (toast && content.current) setHeight(content.current.offsetHeight);
  }, [toast]);

  const width = Math.min(window.innerWidth - 2 * island.y, MAX_WIDTH);
  const closed = { width: island.width, height: island.height, borderRadius: island.height / 2 };
  return createPortal(
    <AnimatePresence>
      {toast ? (
        <motion.div
          key="island"
          data-island
          initial={{ ...closed, x: "-50%", boxShadow: "0 0px 0px rgba(0,0,0,0)" }}
          animate={{
            width: width - lift * 0.6,
            height: Math.max(island.height, height - lift),
            borderRadius: Math.min(RADIUS, (height || RADIUS * 2) / 2),
            boxShadow: "0 14px 34px rgba(0,0,0,0.28)",
            transition: OPEN,
          }}
          exit={{ ...closed, boxShadow: "0 0px 0px rgba(0,0,0,0)", transition: CLOSE }}
          className="fixed left-1/2 overflow-hidden bg-black"
          style={{ top: island.y }}
        >
          <AnimatePresence propagate>
            <motion.div
              key={toast.id}
              ref={content}
              initial={{ opacity: 0, scale: 0.82, y: -14, filter: "blur(10px)", x: "-50%" }}
              animate={{
                opacity: 1,
                scale: 1,
                y: 0,
                filter: "blur(0px)",
                transition: { ...OPEN, delay: 0.07, opacity: { duration: 0.22, delay: 0.1 } },
              }}
              exit={{ opacity: 0, scale: 0.8, y: -12, filter: "blur(8px)", transition: { duration: 0.16 } }}
              className="absolute left-1/2 top-0 origin-top px-5 pb-4"
              // Nothing lies behind the camera
              style={{ width, paddingTop: island.height + 4 }}
            >
              {toast.body ?? <Plain {...toast} />}
            </motion.div>
          </AnimatePresence>
        </motion.div>
      ) : null}
    </AnimatePresence>,
    document.body,
  );
}
