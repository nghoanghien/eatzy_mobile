import { RestaurantEvents } from "./events";

export type Scheduler = {
  set: (callback: () => void, ms: number) => unknown;
  clear: (handle: unknown) => void;
};
const timers: Scheduler = {
  set: (callback, ms) => setTimeout(callback, ms),
  clear: (handle) => clearTimeout(handle as ReturnType<typeof setTimeout>),
};

// Reads only. There is deliberately no mutation queue or replay callback here.
export class RestaurantSyncCoordinator {
  private active = true;
  private online = true;
  private stopped = true;
  private generation = 0;
  private timer: unknown;
  private dirty = false;
  private reading = false;
  private cleanup: (() => void)[] = [];
  constructor(
    private readonly events: RestaurantEvents,
    private readonly read: () => Promise<unknown>,
    private readonly silence: () => void,
    private readonly scheduler: Scheduler = timers,
  ) {}
  start() {
    if (!this.stopped) return;
    this.stopped = false;
    this.generation++;
    this.cleanup = [
      this.events.subscribe("/user/queue/orders", () => this.requestRead()),
      this.events.subscribe("/user/queue/system", () => this.requestRead()),
      this.events.subscribeState(() => {
        this.requestRead();
        this.schedule();
      }),
    ];
    this.events.setActive(this.active && this.online);
    this.requestRead();
    this.schedule();
  }
  private ready() {
    return !this.stopped && this.active && this.online;
  }
  setEnvironment(active: boolean, online: boolean) {
    if (this.active === active && this.online === online) return;
    const wasReady = this.ready();
    this.active = active;
    this.online = online;
    if (!active || !online) this.silence();
    this.events.setActive(this.ready());
    if (!wasReady && this.ready()) this.requestRead();
    this.schedule();
  }
  private schedule() {
    if (this.timer !== undefined) this.scheduler.clear(this.timer);
    this.timer = undefined;
    if (!this.ready()) return;
    this.timer = this.scheduler.set(
      () => {
        this.timer = undefined;
        this.requestRead();
        this.schedule();
      },
      this.events.getSnapshot() === "connected" ? 30000 : 5000,
    );
  }
  requestRead() {
    if (!this.ready()) return;
    this.dirty = true;
    if (this.reading) return;
    this.flush();
  }
  private flush() {
    const generation = this.generation;
    this.reading = true;
    this.dirty = false;
    Promise.resolve()
      .then(() => {
        if (this.ready() && generation === this.generation) return this.read();
      })
      .catch(() => {
        /* Query observers own errors; a read failure is never a new-order alert. */
      })
      .finally(() => {
        if (generation !== this.generation) return;
        this.reading = false;
        if (this.dirty && this.ready()) this.flush();
      });
  }
  stop() {
    this.stopped = true;
    this.generation++;
    this.dirty = false;
    this.reading = false;
    if (this.timer !== undefined) this.scheduler.clear(this.timer);
    this.timer = undefined;
    this.cleanup.forEach((cleanup) => cleanup());
    this.cleanup = [];
    this.events.setActive(false);
    this.silence();
  }
}
