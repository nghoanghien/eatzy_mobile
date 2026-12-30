export interface VnpayReturn {
  /** `00` when it was paid, `24` when the customer went back. */
  code: string;
  /** Everything VNPay says about it, with its signature. */
  query: string;
}

const splitUrl = (url: string) => {
  const [address = "", query = ""] = url.split("#")[0]!.split("?");
  return { address: address.replace(/\/+$/, "").toLowerCase(), query };
};

const valueOf = (query: string, name: string) => {
  const pair = query.split("&").find((part) => part.startsWith(`${name}=`));
  return pair && decodeURIComponent(pair.slice(name.length + 1).replace(/\+/g, " "));
};

/**
 * The end of a payment: VNPay sends the browser to the page that the link to pay names, which is one of the website.
 * `null` for every other page. By hand, as the `URL` of React Native cannot read a query.
 */
export function readVnpayReturn(url: string, paymentUrl: string): VnpayReturn | null {
  const { address, query } = splitUrl(url);
  const wanted = valueOf(splitUrl(paymentUrl).query, "vnp_ReturnUrl");
  const code = valueOf(query, "vnp_ResponseCode");
  return wanted && code && splitUrl(wanted).address === address ? { code, query } : null;
}

const isWeb = (url: string) => /^(https?|about|data|blob):/i.test(url);

/** An app of a bank, or VNPay itself: the browser inside this app cannot open those. */
export const isAppLink = (url: string) => !isWeb(url);

/** What the customer reads after coming back without having paid. */
export function describeFailure(code: string): { title: string; text: string } {
  switch (code) {
    case "24":
      return { title: "Payment cancelled", text: "Nothing was charged. You can still pay for this order." };
    case "11":
      return { title: "The time is up", text: "Nothing was charged. VNPay no longer takes a payment for this order." };
    case "51":
      return {
        title: "Not enough money",
        text: "Your account does not hold enough for this order. Nothing was charged.",
      };
    default:
      return { title: "Payment failed", text: "VNPay could not finish the payment. You can try again." };
  }
}
