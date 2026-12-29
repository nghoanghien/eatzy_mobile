import { useState } from "react";
import { sileo } from "@repo/app-ui";
import { pickImage, uploadImage } from "@repo/app-ui/kit";
import { getErrorMessage } from "@repo/lib";
import { useCustomerProfile } from "./useCustomerProfile";

/** Chooses a photo, sends it, and saves it in the profile. */
export function useProfilePhoto() {
  const { updateProfile, isUpdating } = useCustomerProfile();
  const [isSending, setIsSending] = useState(false);

  const changePhoto = async () => {
    try {
      const uri = await pickImage(1, () => setIsSending(true));
      if (!uri) return;
      updateProfile({ user: { avatar: await uploadImage(uri, "avatars") } });
    } catch (error) {
      sileo.error({ title: "The picture was not changed", description: getErrorMessage(error) });
    } finally {
      setIsSending(false);
    }
  };
  return { changePhoto: () => void changePhoto(), isSending: isSending || isUpdating };
}
