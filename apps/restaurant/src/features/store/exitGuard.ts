export class DraftExitGuard {
  private next?: () => void;
  private bypass = false;
  constructor(private readonly current: () => boolean) {}
  allowsExit() {
    return this.bypass;
  }
  request(
    action: () => void,
    dirty: boolean,
    pending: boolean,
  ): "ignored" | "confirm" | "left" {
    if (!this.current() || pending) return "ignored";
    if (!dirty || this.bypass) {
      this.next = undefined;
      action();
      return "left";
    }
    this.next = action;
    return "confirm";
  }
  discard(pending: boolean): boolean {
    if (!this.current() || pending || !this.next) return false;
    const action = this.next;
    this.next = undefined;
    this.bypass = true;
    action();
    return true;
  }
  cancel() {
    this.next = undefined;
  }
}
