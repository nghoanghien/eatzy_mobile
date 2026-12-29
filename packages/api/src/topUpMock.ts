import type { BankTransfer, TopUp } from "@repo/types";
import { answer, refuse, type Data } from "./mockTools";

/** A bank transfer arrives by itself after that long. */
export const TRANSFER_MS = 25_000;
export const PAY_WITHIN_MS = 15 * 60_000;
const LEAST = 10_000;
const MOST = 100_000_000;

/** An account that does not exist: nobody can pay to it by mistake. */
export function sampleTransfer(amount: number, content: string): BankTransfer {
  const qr = new URLSearchParams({ acc: "0000000000", bank: "MB", amount: String(amount), des: content });
  return {
    bankCode: "MB",
    bankName: "MB Bank",
    accountNumber: "0000000000",
    accountName: "EATZY DEMO",
    content,
    qrUrl: `https://vietqr.app/img?${qr}&template=qronly`,
  };
}

/** Top-ups of a wallet, for the mock mode. `credit` is called once for each, when its money is there. */
export function createTopUpMock(clock: () => number, credit: (amount: number, at: number) => void) {
  const topUps: { id: number; amount: number; startedAt: number; isPaid: boolean }[] = [];

  const settle = () => {
    for (const topUp of topUps) {
      const at = topUp.startedAt + TRANSFER_MS;
      if (topUp.isPaid || clock() < at) continue;
      topUp.isPaid = true;
      credit(topUp.amount, at);
    }
  };

  const describe = ({ id, amount, startedAt, isPaid }: (typeof topUps)[number]): TopUp => ({
    id,
    status: isPaid ? "PAID" : "WAITING_PAYMENT",
    amount,
    expiresAt: new Date(startedAt + PAY_WITHIN_MS).toISOString(),
    needsReview: false,
    transfer: isPaid ? null : sampleTransfer(amount, `EATZYNAP${id}`),
  });

  const start = (amount: number) => {
    if (!Number.isInteger(amount) || amount < LEAST || amount > MOST) refuse(400, "Số tiền nạp không hợp lệ.");
    const earlier = topUps.find((one) => !one.isPaid && one.amount === amount);
    if (earlier) return earlier;
    const topUp = { id: 501 + topUps.length, amount, startedAt: clock(), isPaid: false };
    topUps.push(topUp);
    return topUp;
  };

  return {
    /** Before the wallet is looked at. */
    settle,
    /** `undefined` when it is not about a top-up. */
    serve: (route: string, method: string, data: Data): unknown => {
      const [, id] = /^\/payment\/sepay\/top-ups(?:\/(\d+))?$/.exec(route) ?? [];
      if (id === undefined && !(route === "/payment/sepay/top-ups" && method === "POST")) return undefined;
      settle();
      if (id === undefined) return answer(describe(start(Number((data as { amount?: unknown }).amount))));
      const found = topUps.find((topUp) => topUp.id === Number(id));
      return found ? answer(describe(found)) : refuse(404, "Không tìm thấy lần nạp tiền.");
    },
  };
}
