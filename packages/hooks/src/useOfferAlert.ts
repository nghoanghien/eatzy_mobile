import { useEffect, useRef, useCallback } from "react";
import { AlertSound } from "@repo/lib/audio";
import { AUDIO_CONFIG } from "@repo/config";

export interface DriverOfferLike {
  id: string;
  expiresAt?: number;
}

/**
 * Pure helper function to check whether an incoming offer is currently active and unexpired.
 */
export function isOfferActive(
  offer: DriverOfferLike | null,
  countdown?: number,
  now: number = Date.now()
): boolean {
  if (!offer) return false;
  if (countdown !== undefined && countdown <= 0) return false;
  if (offer.expiresAt !== undefined && now >= offer.expiresAt) return false;
  return true;
}

/**
 * Hook for Driver app.
 * Plays alert sound for incoming order offers.
 * Automatically stops when driver accepts, rejects, or offer expires (15s countdown).
 */
export function useOfferAlert(
  offer: DriverOfferLike | null,
  countdown?: number
) {
  const currentOfferIdRef = useRef<string | null>(null);

  const stopAlert = useCallback(() => {
    if (currentOfferIdRef.current) {
      AlertSound.stopLoop(`driver_offer_${currentOfferIdRef.current}`);
      currentOfferIdRef.current = null;
    }
  }, []);

  useEffect(() => {
    const isValid = isOfferActive(offer, countdown);

    if (isValid && offer) {
      if (currentOfferIdRef.current !== offer.id) {
        // Stop any previous offer alert
        stopAlert();

        currentOfferIdRef.current = offer.id;
        AlertSound.startLoop("driverOffer", {
          key: `driver_offer_${offer.id}`,
          maxDurationMs: AUDIO_CONFIG.DRIVER_OFFER_MAX_DURATION_MS,
        });
      }
    } else {
      // Offer expired, accepted, rejected, or dismissed
      stopAlert();
    }
  }, [offer, countdown, stopAlert]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopAlert();
    };
  }, [stopAlert]);

  return {
    stopAlert,
  };
}
