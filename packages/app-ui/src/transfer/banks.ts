import type { BankTransfer } from "@repo/types";

/** An app that VietQR can open, see https://www.vietqr.io/deeplink */
export interface BankApp {
  id: string;
  name: string;
  logo: string;
  /** Opens with the account, the amount and the content filled in. The others only open. */
  isFilledIn: boolean;
}

const logo = (code: string) => `https://cdn.vietqr.io/img/${code}.png`;

/** Those that fill in the transfer. */
export const FILLED_IN_APPS: BankApp[] = [
  { id: "mb", name: "MB Bank", logo: logo("MB"), isFilledIn: true },
  { id: "icb", name: "VietinBank", logo: logo("ICB"), isFilledIn: true },
  { id: "bidv", name: "BIDV", logo: logo("BIDV"), isFilledIn: true },
  { id: "acb", name: "ACB ONE", logo: logo("ACB"), isFilledIn: true },
  { id: "ocb", name: "OCB OMNI", logo: logo("OCB"), isFilledIn: true },
];

const other = (id: string, name: string, icon = id): BankApp => ({
  id,
  name,
  logo: `https://cdn.vietqr.io/bank-app-icon/${icon}-android.webp`,
  isFilledIn: false,
});

/** The most used ones first, from https://api.vietqr.io/v2/android-app-deeplinks. In here, so that they are there at once. */
export const OTHER_APPS: BankApp[] = [
  other("vcb", "Vietcombank"),
  other("vba", "Agribank"),
  other("tcb", "Techcombank"),
  other("vpb", "VPBank"),
  other("tpb", "TPBank"),
  other("cake", "CAKE"),
  other("lpb", "LPBank"),
  other("timo", "Timo"),
  other("vib-2", "VIB"),
  other("hdb", "HDBank"),
  other("shb", "SHB"),
  other("seab", "SeABank"),
  other("shbvn", "Shinhan"),
  other("scb", "SCB"),
  other("abb", "ABBANK"),
  other("eib", "Eximbank"),
  other("coopbank", "Co-opBank"),
  other("pvcb", "PVcomBank"),
  other("klb", "KienlongBank"),
  other("ncb", "NCB"),
  other("bvb", "BAOVIET"),
  other("vab", "Vietbank"),
  other("mbv", "MBV", "oceanbank"),
  other("wvn", "Woori"),
  other("pbvn", "Public Bank"),
  other("sgicb", "SAIGONBANK"),
  other("cimb", "CIMB"),
];

/** Opens the app of the bank. The page of VietQR in between needs the browser, and shows a small ad. */
export function bankLink(app: BankApp, transfer: BankTransfer, amount: number, returnTo: string): string {
  const values = {
    app: app.id,
    ba: `${transfer.accountNumber}@${transfer.bankCode.toLowerCase()}`,
    am: String(Math.round(amount)),
    tn: transfer.content,
    bn: transfer.accountName,
    url: returnTo,
  };
  const query = Object.entries(values).map(([key, value]) => `${key}=${encodeURIComponent(value)}`);
  return `https://dl.vietqr.io/pay?${query.join("&")}`;
}
