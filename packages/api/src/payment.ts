import { http } from "./http";

export const paymentApi = {
  /**
   * GET /api/v1/payment/vnpay/callback, with everything VNPay added to the address of the page after the payment. It is
   * signed by VNPay, so the backend can believe it, and it does not matter how often it gets there.
   */
  confirmVnpay: (query: string) => http.get(`/api/v1/payment/vnpay/callback?${query}`) as unknown as Promise<unknown>,
};
