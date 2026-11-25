import { fileApi } from "@repo/api";

export const isOnPhone = (uri: string) => /^(file|content):/.test(uri);

/** Sends a picture that was just chosen, and gives back its address. Any other one stays as it is. */
export async function uploadImage(uri: string | undefined, folder: string): Promise<string | undefined> {
  if (!uri || !isOnPhone(uri)) return uri;
  const name = uri.split("/").pop() || "photo.jpg";
  const type = /\.png$/i.test(name) ? "image/png" : /\.webp$/i.test(name) ? "image/webp" : "image/jpeg";
  const { data } = await fileApi.uploadFile({ uri, name, type }, folder);
  if (!data?.fileName) throw new Error("Could not upload the photo, please try again.");
  return data.fileName;
}
