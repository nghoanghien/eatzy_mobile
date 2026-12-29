import type { BankTransferPayment, IBackendRes, TopUp } from "@repo/types";
import { http } from "./http";

/** Payment by bank transfer, of an order or into the own wallet. The backend hears of the money from SePay. */
export const bankTransferApi = {
  /** GET /api/v1/payment/sepay/orders/:id. 404 in the first moment, until the payment has been set up */
  getByOrder: (orderId: number) =>
    http.get<IBackendRes<BankTransferPayment>>(`/api/v1/payment/sepay/orders/${orderId}`) as unknown as Promise<
      IBackendRes<BankTransferPayment>
    >,
  /** POST /api/v1/payment/sepay/top-ups. Gives the same one again while it can still be paid */
  startTopUp: (amount: number) =>
    http.post<IBackendRes<TopUp>>("/api/v1/payment/sepay/top-ups", { amount }) as unknown as Promise<
      IBackendRes<TopUp>
    >,
  /** GET /api/v1/payment/sepay/top-ups/:id, only of the own ones */
  getTopUp: (id: number) =>
    http.get<IBackendRes<TopUp>>(`/api/v1/payment/sepay/top-ups/${id}`) as unknown as Promise<IBackendRes<TopUp>>,
};
