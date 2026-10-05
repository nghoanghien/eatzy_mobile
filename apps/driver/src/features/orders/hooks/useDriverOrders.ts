import { useState, useEffect } from "react";
import { formatVnd } from "@repo/lib";

export interface DriverOrderOffer {
  id: string;
  restaurantName: string;
  restaurantAddress: string;
  customerName: string;
  customerAddress: string;
  distanceKm: number;
  deliveryFee: number;
  itemsCount: number;
}

export type OrderStep = "to_restaurant" | "picking_up" | "delivering" | "completed";

export function useDriverOrders(isOnline: boolean) {
  const [offer, setOffer] = useState<DriverOrderOffer | null>(null);
  const [countdown, setCountdown] = useState(15);
  const [activeOrder, setActiveOrder] = useState<DriverOrderOffer | null>(null);
  const [currentStep, setCurrentStep] = useState<OrderStep>("to_restaurant");

  // Simulate incoming order after 5s when online and no active order
  useEffect(() => {
    if (!isOnline || activeOrder || offer) return;

    const timer = setTimeout(() => {
      setOffer({
        id: "EAT-" + Math.floor(1000 + Math.random() * 9000),
        restaurantName: "Cơm Niêu Singapore Pasteur",
        restaurantAddress: "128 Pasteur, Bến Nghé, Quận 1",
        customerName: "Nguyễn Văn Hùng",
        customerAddress: "Chung cư Vinhomes Central Park, Bình Thạnh",
        distanceKm: 3.8,
        deliveryFee: 42000,
        itemsCount: 3,
      });
      setCountdown(15);
    }, 4500);

    return () => clearTimeout(timer);
  }, [isOnline, activeOrder, offer]);

  // Offer countdown
  useEffect(() => {
    if (!offer) return;
    if (countdown <= 0) {
      setOffer(null);
      return;
    }
    const interval = setInterval(() => {
      setCountdown((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [offer, countdown]);

  const acceptOffer = () => {
    if (offer) {
      setActiveOrder(offer);
      setOffer(null);
      setCurrentStep("to_restaurant");
    }
  };

  const rejectOffer = () => {
    setOffer(null);
  };

  const advanceStep = () => {
    if (currentStep === "to_restaurant") setCurrentStep("picking_up");
    else if (currentStep === "picking_up") setCurrentStep("delivering");
    else if (currentStep === "delivering") {
      setCurrentStep("completed");
      setTimeout(() => {
        setActiveOrder(null);
      }, 1500);
    }
  };

  return {
    offer,
    countdown,
    activeOrder,
    currentStep,
    acceptOffer,
    rejectOffer,
    advanceStep,
    formatVnd,
  };
}
