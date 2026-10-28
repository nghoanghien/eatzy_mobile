import { useCallback, useRef, useState } from 'react';
import type { NativeScrollEvent, NativeSyntheticEvent } from 'react-native';

export interface UseScrollVisibilityOptions {
  hideThreshold?: number;
  onVisibilityChange?: (visible: boolean) => void;
}

export interface UseScrollVisibilityResult {
  isVisible: boolean;
  handleScroll: (event: NativeSyntheticEvent<NativeScrollEvent>) => void;
}

/**
 * Mobile scroll visibility hook for React Native ScrollView / FlatList.
 * Hides navbars or action buttons on scroll down, shows on scroll up.
 */
export function useScrollVisibility({
  hideThreshold = 80,
  onVisibilityChange,
}: UseScrollVisibilityOptions = {}): UseScrollVisibilityResult {
  const lastScrollPos = useRef(0);
  const [isVisible, setIsVisible] = useState(true);

  const handleScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      const currentScrollPos = event.nativeEvent.contentOffset.y;

      if (currentScrollPos <= 10) {
        if (!isVisible) {
          setIsVisible(true);
          onVisibilityChange?.(true);
        }
        lastScrollPos.current = currentScrollPos;
        return;
      }

      if (currentScrollPos > lastScrollPos.current + 15 && currentScrollPos > hideThreshold) {
        if (isVisible) {
          setIsVisible(false);
          onVisibilityChange?.(false);
        }
      } else if (currentScrollPos < lastScrollPos.current - 15) {
        if (!isVisible) {
          setIsVisible(true);
          onVisibilityChange?.(true);
        }
      }

      lastScrollPos.current = currentScrollPos;
    },
    [hideThreshold, isVisible, onVisibilityChange]
  );

  return {
    isVisible,
    handleScroll,
  };
}
