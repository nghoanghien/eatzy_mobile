import { useState, useEffect } from "react";

export interface UserLocation {
  latitude: number;
  longitude: number;
  address?: string;
  city?: string;
}

const DEFAULT_LOCATION: UserLocation = {
  latitude: 10.7769,
  longitude: 106.7009,
  address: "Quận 1, TP. Hồ Chí Minh",
  city: "Hồ Chí Minh",
};

export function useUserLocation() {
  const [location, setLocation] = useState<UserLocation>(DEFAULT_LOCATION);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const updateLocation = (newLoc: Partial<UserLocation>) => {
    setLocation((prev) => ({ ...prev, ...newLoc }));
  };

  return {
    location,
    isLoading,
    error,
    updateLocation,
  };
}
