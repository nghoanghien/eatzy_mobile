import { z } from "@repo/lib/zod";
import { parseSchedule } from "../../features/store/schedule";
import { RestaurantApiError } from "./errors";
const image = z
  .string()
  .refine(
    (value) => value === "" || /^https?:\/\/\S+$/.test(value),
    "Ảnh cần URL http/https.",
  );
export const storePatchSchema = z
  .object({
    name: z.string().trim().min(2, "Tên quán tối thiểu 2 ký tự."),
    description: z.string(),
    address: z.string().trim().min(1, "Nhập địa chỉ quán."),
    contactPhone: z
      .string()
      .trim()
      .refine(
        (value) =>
          value === "" ||
          (/^\+?[\d ()-]{6,25}$/.test(value) &&
            value.replace(/\D/g, "").length >= 6),
        "Số liên hệ không hợp lệ.",
      ),
    latitude: z.number().finite().min(-90).max(90),
    longitude: z.number().finite().min(-180).max(180),
    avatarUrl: image,
    coverImageUrl: image,
    schedule: z
      .string()
      .refine(
        (value) => parseSchedule(value).kind === "valid",
        "Lịch hoạt động không hợp lệ.",
      ),
  })
  .partial()
  .strict()
  .superRefine((patch, ctx) => {
    if (!Object.values(patch).some((value) => value !== undefined))
      ctx.addIssue({ code: "custom", message: "Chưa có thay đổi để lưu." });
    if ((patch.latitude !== undefined) !== (patch.longitude !== undefined))
      ctx.addIssue({
        code: "custom",
        path: ["latitude"],
        message: "Cần nhập cả vĩ độ và kinh độ.",
      });
  });
export type StorePatch = z.infer<typeof storePatchSchema>;
export function validateStorePatch(input: unknown): StorePatch {
  const result = storePatchSchema.safeParse(input);
  if (!result.success)
    throw new RestaurantApiError(
      result.error.issues
        .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
        .join("\n"),
      400,
    );
  return Object.fromEntries(
    Object.entries(result.data).filter(([, value]) => value !== undefined),
  );
}
