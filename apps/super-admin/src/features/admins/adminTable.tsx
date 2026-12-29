import React from "react";
import type { Admin } from "@repo/types";
import { Lines, Pill, Who, type TableColumn } from "@repo/app-ui/kit";
import { accountState } from "@/shared/labels";
import { accessText } from "./admins";

/** For a tablet. */
export const ADMIN_COLUMNS: TableColumn<Admin>[] = [
  {
    id: "admin",
    label: "Admin",
    flex: 2.2,
    shape: "who",
    cell: ({ id, name, email }) => <Who name={name} person={{}} title={name} note={`#${id} · ${email}`} />,
  },
  {
    id: "access",
    label: "Access",
    flex: 2,
    cell: (admin) => <Lines title={accessText(admin).role} note={accessText(admin).pages} />,
  },
  {
    id: "phone",
    label: "Phone",
    flex: 1.1,
    cell: ({ phoneNumber }) => <Lines title={phoneNumber || "--"} />,
  },
  {
    id: "status",
    label: "Account",
    flex: 0.9,
    shape: "pill",
    cell: ({ isActive }) => <Pill {...accountState(isActive)} />,
  },
];
