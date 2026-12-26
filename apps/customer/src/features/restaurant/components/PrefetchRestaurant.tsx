import { useEffect, useState } from "react";
import { afterSplash } from "@repo/app-ui";
import { useRestaurantWithMenu } from "../hooks/useRestaurantDetail";

/** Long enough that restaurants the user only swipes past are not requested. */
const SETTLE_MS = 400;

function Loader({ slug }: { slug: string }) {
  useRestaurantWithMenu(slug);
  return null;
}

/** Loads the restaurant on screen ahead of time, so that opening it shows the menu and not a skeleton. */
export function PrefetchRestaurant({ slug }: { slug?: string }) {
  const [settledSlug, setSettledSlug] = useState<string>();

  useEffect(() => afterSplash(() => setSettledSlug(slug), SETTLE_MS), [slug]);

  return settledSlug ? <Loader slug={settledSlug} /> : null;
}
