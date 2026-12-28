import React from "react";
import { builtWhenOpened, useIsPageVisible, useIsTablet } from "@repo/app-ui";
import CurrentOrders from "@/features/orders/components/CurrentOrders";

/** On a phone. A tablet has them in a drawer over any page. */
function CurrentOrdersPage() {
  const isTablet = useIsTablet();
  const isVisible = useIsPageVisible();
  return isTablet ? null : <CurrentOrders open={isVisible} />;
}

export default React.memo(builtWhenOpened(CurrentOrdersPage));
