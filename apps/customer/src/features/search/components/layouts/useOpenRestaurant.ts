import { useRouter } from "expo-router";
import { useLoading } from "@repo/ui";

/** Opens the restaurant once the tap ripple has had time to show (web: 300 ms). */
export function useOpenRestaurant(slug: string | undefined) {
  const router = useRouter();
  const { show } = useLoading();
  return () => {
    setTimeout(() => {
      show("Opening restaurant details");
      router.push(`/restaurants/${slug}`);
    }, 300);
  };
}
