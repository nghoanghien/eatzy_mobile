import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";
import { Platform } from "react-native";

/** Enough to read a document by. A photo of a phone is several times larger than what the server takes. */
const LONGEST_SIDE = 1600;
/** Sent as they are when small. The server takes no HEIC, and a JPEG can hold the place where it was taken. */
const KEPT = ["image/png", "image/webp"];

async function shrink({ uri, width, height, mimeType = "" }: ImagePicker.ImagePickerAsset): Promise<string> {
  const isLarge = Math.max(width, height) > LONGEST_SIDE;
  if (!isLarge && KEPT.includes(mimeType)) return uri;
  const picture = ImageManipulator.manipulate(uri);
  if (isLarge) picture.resize(width >= height ? { width: LONGEST_SIDE } : { height: LONGEST_SIDE });
  const image = await picture.renderAsync();
  return (await image.saveAsync({ compress: 0.8, format: SaveFormat.JPEG })).uri;
}

/** The address of a picture on the phone, or nothing when none was chosen. */
export async function pickImage(ratio: number, onChosen?: () => void): Promise<string | null> {
  const { assets, canceled } = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ["images"],
    // The iPhone only cuts squares, which would take the edges off a paper or a cover
    allowsEditing: ratio === 1 || Platform.OS !== "ios",
    aspect: ratio === 1 ? [1, 1] : [Math.round(ratio * 9), 9],
    quality: 0.8,
  });
  const chosen = canceled ? undefined : assets[0];
  if (!chosen) return null;
  onChosen?.();
  return shrink(chosen);
}
