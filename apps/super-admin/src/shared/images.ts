import * as ImagePicker from "expo-image-picker";
import { fileApi } from "@repo/api";

/** The address of a picture on the phone, or nothing when none was chosen. */
export async function pickImage(ratio: number): Promise<string | null> {
  const { assets, canceled } = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ["images"],
    allowsEditing: true,
    aspect: ratio === 1 ? [1, 1] : [Math.round(ratio * 9), 9],
    quality: 0.8,
  });
  return canceled ? null : (assets[0]?.uri ?? null);
}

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
