import { http } from "./http";
import { IBackendRes, ResUploadFileDTO } from "../../types";

/** What React Native puts in a form instead of a `File`. */
export interface UploadableFile {
  uri: string;
  name: string;
  type: string;
}

/** Not every server has a place for files. */
export const NO_UPLOADS = "This server cannot store photos yet. Leave the photo as it was and save again.";

export const fileApi = {
  uploadFile: (file: File | UploadableFile, folder: string = "general") => {
    const formData = new FormData();
    formData.append("file", file as File);
    formData.append("folder", folder);

    const answer = http.post<IBackendRes<ResUploadFileDTO>>("/api/v1/files", formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
      // A photo over a slow connection
      timeout: 90_000,
    }) as unknown as Promise<IBackendRes<ResUploadFileDTO>>;
    return answer.catch((error: unknown) => {
      if ((error as { statusCode?: unknown } | null)?.statusCode === 404) throw new Error(NO_UPLOADS);
      throw error;
    });
  },
};
