/**
 * In-memory draft manager for chat sessions.
 * Preserves unsent drafts across navigation transitions within the active session.
 */
class ChatDraftManager {
  private drafts: Map<number | string, string> = new Map();

  getDraft(orderId: number | string): string {
    return this.drafts.get(orderId) || "";
  }

  setDraft(orderId: number | string, text: string): void {
    if (!text || text.length === 0) {
      this.drafts.delete(orderId);
    } else {
      this.drafts.set(orderId, text);
    }
  }

  clearDraft(orderId: number | string): void {
    this.drafts.delete(orderId);
  }

  hasDraft(orderId: number | string): boolean {
    const val = this.drafts.get(orderId);
    return Boolean(val && val.trim().length > 0);
  }

  clearAll(): void {
    this.drafts.clear();
  }
}

export const chatDraftManager = new ChatDraftManager();
export default chatDraftManager;
