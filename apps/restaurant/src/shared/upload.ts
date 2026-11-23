import { restaurantApi, restaurantConfig } from "@/services/restaurant-api";

/** Sends a picture that was just chosen, and gives back its address. Any other one stays as it is. */
export async function uploadPicture(uri: string, folder: string): Promise<string> {
  if (!/^(file|content):/.test(uri) || restaurantConfig.isMock) return uri;
  const name = uri.split("/").pop() || "photo.jpg";
  const type = /\.png$/i.test(name) ? "image/png" : /\.webp$/i.test(name) ? "image/webp" : "image/jpeg";
  return restaurantApi.files.upload({ uri, name, type }, folder);
}
