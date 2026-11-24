import * as ImagePicker from "expo-image-picker";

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
