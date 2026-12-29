import { requireOptionalNativeModule } from "expo";

/** Not there in an app that was built before it. */
const native = requireOptionalNativeModule<{ save: (url: string, name: string) => Promise<boolean> }>(
  "EatzyPhotoSaver",
);

/**
 * Puts a picture from the web, or a file, into the photos of the phone, and says whether it is there now. Android before 10 would
 * have to be asked for all photos and says no; an iPhone asks once whether the app may add some.
 */
export const savePhoto = async (url: string, name: string): Promise<boolean> =>
  (await native?.save(url, name).catch(() => false)) ?? false;
