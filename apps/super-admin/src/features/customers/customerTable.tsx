import React from "react";
import type { ResCustomerProfileDTO } from "@repo/types";
import { Lines, Pill, Who, type TableColumn } from "@repo/app-ui/kit";
import { accountState } from "@/shared/labels";

/** For a tablet. */
export const CUSTOMER_COLUMNS: TableColumn<ResCustomerProfileDTO>[] = [
  {
    id: "customer",
    label: "Customer",
    flex: 2.2,
    shape: "who",
    cell: ({ id, user }) => (
      <Who
        name={user.name}
        photo={user.avatar}
        person={user}
        title={user.name}
        note={user.email ? `#${id} · ${user.email}` : `#${id}`}
      />
    ),
  },
  {
    id: "phone",
    label: "Phone",
    flex: 1.2,
    cell: ({ user }) => <Lines title={user.phoneNumber || "--"} />,
  },
  {
    id: "hometown",
    label: "Hometown",
    flex: 1.4,
    cell: ({ hometown }) => <Lines title={hometown || "--"} />,
  },
  {
    id: "status",
    label: "Account",
    flex: 0.9,
    shape: "pill",
    cell: ({ user }) => <Pill {...accountState(user.isActive)} />,
  },
];
