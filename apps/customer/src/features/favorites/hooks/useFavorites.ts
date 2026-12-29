
import { playUiSound } from "@repo/ui";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { favoriteApi } from "@repo/api";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { useCallback } from "react";
import { sileo } from "@repo/app-ui";

export function useFavorites() {
  const { user, isLoading: isAuthLoading } = useAuth();
  const queryClient = useQueryClient();
  const isLoggedIn = !!user?.id;

  // Fetch all favorites for current user (uses backend auth context)
  const { data: favorites = [], isLoading: isQueryLoading } = useQuery({
    queryKey: ["favorites", "my"],
    queryFn: async () => {
      const response = await favoriteApi.getMyFavorites();
      // The restaurant of a favourite may be gone
      return (response.data ?? []).filter((favorite) => favorite.restaurant);
    },
    enabled: isLoggedIn,
  });

  const isLoading = isAuthLoading || (isLoggedIn && isQueryLoading);

  const isFavorite = useCallback(
    (restaurantId: number) => {
      return favorites.some((f) => f.restaurant.id === restaurantId);
    },
    [favorites]
  );

  const getFavoriteId = useCallback(
    (restaurantId: number) => {
      return favorites.find((f) => f.restaurant.id === restaurantId)?.id;
    },
    [favorites]
  );

  // Mutation to add favorite
  const addMutation = useMutation({
    mutationFn: (vars: { id: number; name: string }) =>
      favoriteApi.addFavorite({
        restaurant: { id: vars.id },
      }),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["favorites", "my"] });
      sileo.success({
        title: "Added to your favorites",
        description: variables.name,
        actionType: "favorite_add"
      } as any);
    },
    onError: (error) => {
      sileo.error({
        title: "Something went wrong",
        description: error.message,
        actionType: "favorite_error"
      } as any);
    },
  });

  // Mutation to remove favorite
  const removeMutation = useMutation({
    mutationFn: (vars: { id: number; name: string }) => favoriteApi.removeFavorite(vars.id),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["favorites", "my"] });
      sileo.success({
        title: "Removed from your favorites",
        description: variables.name,
        actionType: "favorite_remove"
      } as any);
    },
    onError: (error) => {
      sileo.error({
        title: "Something went wrong",
        description: error.message,
        actionType: "favorite_error"
      } as any);
    },
  });

  const toggleFavorite = useCallback(
    async (restaurantId: number, restaurantName: string = "Store") => {
      if (!isLoggedIn) {
        sileo.error({
          title: "Something went wrong",
          description: "Please log in to do this",
        });
        return;
      }

      const existingFavoriteId = getFavoriteId(restaurantId);
      playUiSound(existingFavoriteId ? "unlike" : "like");

      if (existingFavoriteId) {
        await removeMutation.mutateAsync({ id: existingFavoriteId, name: restaurantName });
      } else {
        await addMutation.mutateAsync({ id: restaurantId, name: restaurantName });
      }
    },
    [isLoggedIn, getFavoriteId, removeMutation, addMutation]
  );

  const isRestaurantMutating = useCallback(
    (restaurantId: number) => {
      const favoriteId = getFavoriteId(restaurantId);
      return (
        (addMutation.isPending && addMutation.variables?.id === restaurantId) ||
        (removeMutation.isPending && removeMutation.variables?.id === favoriteId)
      );
    },
    [addMutation.isPending, addMutation.variables, removeMutation.isPending, removeMutation.variables, getFavoriteId]
  );

  const refresh = useCallback(async () => {
    await Promise.all([
      queryClient.resetQueries({ queryKey: ["favorites", "my"] }),
      new Promise((resolve) => setTimeout(resolve, 800)),
    ]);
  }, [queryClient]);

  return {
    favorites,
    isLoading,
    isFavorite,
    toggleFavorite,
    isMutating: addMutation.isPending || removeMutation.isPending,
    isRestaurantMutating,
    refresh,
  };
}
