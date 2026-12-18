import { useRouter } from "expo-router";

/** The glow of the tap is on its way by then; the page has grey shapes to show at once. */
const TAP_MS = 60;

export function useOpenRestaurant(slug: string | undefined) {
  const router = useRouter();
  return () => {
    setTimeout(() => router.push(`/restaurants/${slug}`), TAP_MS);
  };
}
