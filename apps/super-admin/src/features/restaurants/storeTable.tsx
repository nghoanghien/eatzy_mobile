import React from "react";
import type { Restaurant } from "@repo/types";
import { Lines, Pill, Rating, Who, count, type TableColumn } from "@repo/app-ui/kit";
import { accountState, storeStatus } from "@/shared/labels";

/** What the web shows of each store, for a tablet. */
export const STORE_COLUMNS: TableColumn<Restaurant>[] = [
  {
    id: "store",
    label: "Store",
    flex: 2.6,
    shape: "who",
    cell: ({ id, name, avatarUrl, coverImageUrl, owner, ownerId }) => (
      <Who
        name={name}
        photo={avatarUrl || coverImageUrl}
        title={name}
        note={`#${id} · ${owner?.name || (ownerId ? `Owner #${ownerId}` : "No owner yet")}`}
      />
    ),
  },
  {
    id: "contact",
    label: "Address & phone",
    flex: 2.2,
    cell: ({ address, contactPhone }) => (
      <Lines title={address || "No address yet"} note={contactPhone || "No phone number yet"} />
    ),
  },
  {
    id: "rating",
    label: "Rating",
    flex: 1.1,
    cell: ({ averageRating, reviewCount }) => (
      <Rating value={averageRating} note={reviewCount ? count(reviewCount, "review") : undefined} />
    ),
  },
  {
    id: "commission",
    label: "Commission",
    flex: 0.9,
    isExtra: true,
    cell: ({ commissionRate }) => <Lines title={commissionRate ? `${Math.round(commissionRate)}%` : "--"} />,
  },
  {
    id: "status",
    label: "Status",
    flex: 1.1,
    shape: "pill",
    cell: ({ status, owner }) => <Pill {...(owner?.isActive === false ? accountState(false) : storeStatus(status))} />,
  },
];
