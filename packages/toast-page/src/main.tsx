import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { sileo, Toaster } from "sileo";
import { IslandToaster, islandToast } from "./IslandToast";
import { renderCustomDescription, type ExtendedToastOptions } from "./ToastRenderer";
import type { Area, FromPage, Island, PageToast, ToastKind, ToPage } from "./messages";

declare global {
  interface Window {
    ReactNativeWebView?: { postMessage: (message: string) => void };
    receive: (message: ToPage) => void;
  }
}

const post = (message: FromPage) => window.ReactNativeWebView?.postMessage(JSON.stringify(message));

/** The titles that the web app fixes (its `components/DynamicIslandToast.tsx`); the body keeps the caller's. */
const FIXED_TITLES: Partial<Record<`${ToastKind}:${string}`, string>> = {
  "success:order_cancel": "Đơn Hàng Đã Được Hủy",
  "success:order_place": "Đặt hàng thành công",
  "success:cart_add": "Đã thêm vào giỏ hàng",
  "error:store_closed": "Nhà hàng tạm đóng cửa",
};

/** What `ToastRenderer` draws for these does not say what happened: the pill above it does, which an island has not. */
const NEEDS_TITLE = new Set<string | undefined>(["cart_add", "order_place"]);

let island: Island | null = null;

function show(id: number, kind: ToastKind, toast: PageToast) {
  const options: ExtendedToastOptions = {
    ...toast,
    onViewOrder: () => post({ type: "press", id, action: "viewOrder" }),
    onReply: () => post({ type: "press", id, action: "reply" }),
  };
  const title = FIXED_TITLES[`${kind}:${toast.actionType}`] ?? toast.title;
  const body = kind === "info" ? null : renderCustomDescription(options);
  if (!island) return void sileo[kind]({ ...toast, title, description: body || toast.description });
  islandToast.show({
    id,
    kind,
    title,
    description: toast.description,
    duration: toast.duration,
    body: body && (
      <>
        {NEEDS_TITLE.has(toast.actionType) ? (
          <div className="pb-1 text-left text-[13px] font-bold text-primary">{title}</div>
        ) : null}
        {body}
      </>
    ),
  });
}

// ----- where the toast is -----

const WATCH_MS = 60;
let watch: number | undefined;
let lastReport = "";

function reportArea() {
  const toasts = [...document.querySelectorAll<HTMLElement>("[data-sileo-toast],[data-island]")];
  const current = toasts.find((el) => el.dataset.exiting !== "true");
  let area: Area | null = null;
  if (current) {
    const isOpen = !!island || current.dataset.expanded === "true";
    // Closed, only the pill counts: the buttons of the app next to it stay free
    const shown = (!isOpen && current.querySelector("[data-sileo-header]")) || current;
    const { x, y, width, height } = shown.getBoundingClientRect();
    area = { x: Math.round(x), y: Math.round(y), width: Math.round(width), height: Math.round(height) };
  }
  const report: FromPage = { type: "area", area, isEmpty: toasts.length === 0 };
  const text = JSON.stringify(report);
  if (text === lastReport) return;
  lastReport = text;
  post(report);
  if (toasts.length === 0) {
    clearInterval(watch);
    watch = undefined;
  }
}

function watchArea() {
  lastReport = "";
  watch ??= window.setInterval(reportArea, WATCH_MS);
}

// ----- touches -----

const TAP_LIMIT = 6;
/** On a touch screen nothing says that the finger is "no longer over" the toast. */
const HOVER_MS = 3000;
/** From there until it leaves. The library would start the whole time of the toast again. */
const LINGER_MS = 1200;
let touched: { target: Element; x: number; y: number; isTap: boolean } | null = null;
let hovered: Element | null = null;
let hoverTimer: number | undefined;
let isLasting = false;

// The library asks for it, and a browser refuses it for touches that it has not seen
Element.prototype.setPointerCapture = () => {};

const pointer = (target: Element, name: string, x: number, y: number) =>
  target.dispatchEvent(
    new PointerEvent(name, {
      bubbles: true,
      cancelable: true,
      composed: true,
      pointerId: 1,
      pointerType: "touch",
      isPrimary: true,
      button: 0,
      buttons: name === "pointerup" ? 0 : 1,
      clientX: x,
      clientY: y,
    }),
  );

const mouse = (toast: Element, name: "mouseover" | "mouseout") =>
  toast.dispatchEvent(new MouseEvent(name, { bubbles: true, relatedTarget: document.body }));

/**
 * The library keeps every toast for as long as the mouse is over one, and only hears that it left from a toast that is
 * still there. So this comes before anything that takes the toast away: otherwise no later one would ever leave.
 */
function leave() {
  clearTimeout(hoverTimer);
  if (hovered) mouse(hovered, "mouseout");
  hovered = null;
}

function enter(toast: Element) {
  leave();
  hovered = toast;
  mouse(toast, "mouseover");
  hoverTimer = window.setTimeout(() => {
    leave();
    if (!isLasting) hoverTimer = window.setTimeout(dismiss, LINGER_MS);
  }, HOVER_MS);
}

/** Every toast takes the place of the last, under the one name that the library gives. */
const dismiss = () => sileo.dismiss("sileo-default");

function clear() {
  leave();
  sileo.clear();
  islandToast.clear();
}

function touch(phase: "down" | "move" | "up" | "cancel", x: number, y: number) {
  if (phase === "down") {
    clearTimeout(hoverTimer);
    const target = document.elementFromPoint(x, y);
    if (!target) return;
    touched = { target, x, y, isTap: true };
    pointer(target, "pointerdown", x, y);
    return;
  }
  if (!touched) return;
  if (Math.hypot(x - touched.x, y - touched.y) > TAP_LIMIT) touched.isTap = false;
  if (phase === "move") {
    pointer(touched.target, "pointermove", x, y);
    return;
  }
  const { target, isTap } = touched;
  touched = null;
  pointer(target, "pointerup", x, y);
  const toast = target.closest("[data-sileo-toast]");
  if (phase === "cancel" || !isTap || !toast) return leave();
  // What a browser makes of a tap: the mouse comes over it, which opens the toast, and it clicks
  enter(toast);
  (target as HTMLElement).dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
}

window.receive = (message) => {
  if (message.type === "island") {
    island = message.island;
    // At once: a toast may come right behind it
    flushSync(draw);
  } else if (message.type === "show") {
    leave();
    isLasting = message.toast.duration === null;
    show(message.id, message.kind, message.toast);
    watchArea();
  } else if (message.type === "clear") {
    clear();
  } else {
    (island ? islandToast.touch : touch)(message.phase, message.x, message.y);
  }
};

const root = createRoot(document.getElementById("root")!);
const draw = () =>
  root.render(
    <>
      {island ? <IslandToaster island={island} /> : <Toaster position="top-center" theme="light" />}
      {/* The buttons in `ToastRenderer` look for this one */}
      <button data-sileo-clear hidden onClick={clear} />
    </>,
  );
draw();

void document.fonts.ready.then(() => post({ type: "ready" }));
