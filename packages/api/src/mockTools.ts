import { compareBy, compileFilter } from "@repo/mock";
import type { DriverKycRevision, DriverProfile } from "@repo/types";
import { driverKycFields } from "./driver-kyc";

/** What the sample servers of the admin and of the driver have in common. */
export interface Params {
  page?: number;
  size?: number;
  sort?: string;
  filter?: string;
  search?: string;
  isActive?: boolean | string;
}

export type Row = { id: number };
export type Data = Record<string, any>;

/** What axios would throw for an answer of the server that is not 2xx. */
export function refuse(status: number, message: string): never {
  throw Object.assign(new Error(message), { response: { status, data: { statusCode: status, message } } });
}

export const answer = <T>(data: T, message = "Success") => ({ statusCode: 200, message, data });

export function pageOf<T>(rows: T[], params: Params = {}) {
  const page = Number(params.page) || 1;
  const pageSize = Number(params.size) || 10;
  const found = rows.filter(compileFilter(params.filter));
  if (params.sort) found.sort(compareBy(params.sort));
  return answer({
    meta: { page, pageSize, pages: Math.ceil(found.length / pageSize), total: found.length },
    result: found.slice((page - 1) * pageSize, page * pageSize),
  });
}

export const find = <T extends Row>(rows: T[], id: unknown): T =>
  rows.find((row) => row.id === Number(id)) ?? refuse(404, "The data was not found");

export const nextId = (rows: Row[]) => Math.max(0, ...rows.map((row) => row.id)) + 1;

/** Only what was sent; `undefined` is not sent in JSON either. */
export const sent = (data: Data) => Object.fromEntries(Object.entries(data).filter(([, value]) => value !== undefined));

/** What some calls write into the address themselves. (`URLSearchParams` of React Native cannot read.) */
export const queryOf = (url: string): Params =>
  Object.fromEntries(
    (url.split("?")[1] ?? "")
      .split("&")
      .filter(Boolean)
      .map((pair) => {
        const [key = "", value = ""] = pair.replace(/\+/g, " ").split("=");
        return [decodeURIComponent(key), decodeURIComponent(value)];
      }),
  );

/** All the documents of a driver. A revision holds the whole set, not only what is new in it. */
export const documentsOf = (driver: DriverProfile): DriverKycRevision["documents"] =>
  Object.fromEntries(driverKycFields.map((field) => [field, (driver[field] ?? null) as string | number | null]));
