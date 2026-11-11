type Listener = (tab: string) => void;

let target = "home";
const listeners = new Set<Listener>();

/**
 * The tab that was asked for last. Set on the tap itself, before the page change has been rendered: the bar and the
 * pages follow it on the native driver.
 */
export const tabTarget = {
  get: () => target,
  set(tab: string) {
    if (tab === target) return;
    target = tab;
    listeners.forEach((listener) => listener(tab));
  },
  subscribe(listener: Listener) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
};
