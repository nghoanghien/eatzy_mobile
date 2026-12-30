import type {
  BankTransferPayment,
  IBackendRes,
  IncomingTransfer,
  IncomingTransferStatus,
  ResultPaginationDTO,
  TopUp,
} from "@repo/types";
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

  /** GET /api/v1/payment/sepay/transfers, for admins of the finances: the latest first, pages from 1. */
  listTransfers: async (params: { status?: IncomingTransferStatus; page: number; size: number }) => {
    const { data } = (await http.get("/api/v1/payment/sepay/transfers", { params })) as unknown as IBackendRes<{
      items: IncomingTransfer[];
      total: number;
      page: number;
      size: number;
    }>;
    if (!data) throw new Error("Could not load the transfers.");
    const { items, total, page, size } = data;
    const list: ResultPaginationDTO<IncomingTransfer[]> = {
      meta: { page, pageSize: size, pages: Math.ceil(total / size), total },
      result: items,
    };
    return list;
  },
  /** `toWallet` gives the money to the customer it is from; otherwise it was sent back outside Eatzy. */
  settleTransfer: (id: number, decision: { toWallet: boolean; note?: string }) =>
    http.post<IBackendRes<IncomingTransfer>>(
      `/api/v1/payment/sepay/transfers/${id}/resolve`,
      decision,
    ) as unknown as Promise<IBackendRes<IncomingTransfer>>,
};
