export type ReadClock = {
  set: (fn: () => void, ms: number) => unknown;
  clear: (id: unknown) => void;
};
const clock: ReadClock = {
  set: (fn, ms) => setTimeout(fn, ms),
  clear: (id) => clearTimeout(id as ReturnType<typeof setTimeout>),
};
// One timer per focused screen. Slow requests never overlap or build a replay queue.
export class FocusedReads {
  private active = false;
  private stopped = false;
  private running = false;
  private resume = false;
  private timer: unknown;
  constructor(
    private readonly read: () => Promise<unknown>,
    private readonly time: ReadClock = clock,
    private readonly delay = 2000,
  ) {}
  setActive(active: boolean) {
    if (this.stopped || active === this.active) return;
    this.active = active;
    if (this.timer !== undefined) this.time.clear(this.timer);
    this.timer = undefined;
    if (!active) {
      this.resume = false;
      return;
    }
    if (this.running) this.resume = true;
    else void this.tick();
  }
  private async tick() {
    if (!this.active || this.stopped || this.running) return;
    this.running = true;
    try {
      await this.read();
    } catch {
      /* Queries expose their own errors; read failures cannot stop later reconciliation. */
    } finally {
      this.running = false;
      if (this.active && !this.stopped) {
        if (this.resume) {
          this.resume = false;
          void this.tick();
        } else
          this.timer = this.time.set(() => {
            this.timer = undefined;
            void this.tick();
          }, this.delay);
      }
    }
  }
  stop() {
    this.stopped = true;
    this.active = false;
    this.resume = false;
    if (this.timer !== undefined) this.time.clear(this.timer);
    this.timer = undefined;
  }
}
