import { z } from "zod";

/**
 * ============================================================================
 * AUTHENTICATION SCHEMAS
 * ============================================================================
 */
export const loginSchema = z.object({
  username: z.string().min(1, "Vui lòng nhập email hoặc số điện thoại"),
  password: z.string().min(6, "Mật khẩu tối thiểu 6 ký tự"),
});
export type LoginFormData = z.infer<typeof loginSchema>;

export const registerSchema = z.object({
  name: z.string().min(2, "Họ và tên tối thiểu 2 ký tự"),
  email: z.string().email("Email không đúng định dạng"),
  phone: z.string().regex(/^(0|\+84)[3|5|7|8|9][0-9]{8}$/, "Số điện thoại không hợp lệ"),
  password: z.string().min(6, "Mật khẩu tối thiểu 6 ký tự"),
  confirmPassword: z.string().min(6, "Vui lòng xác nhận mật khẩu"),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Mật khẩu xác nhận không khớp",
  path: ["confirmPassword"],
});
export type RegisterFormData = z.infer<typeof registerSchema>;

export const otpVerificationSchema = z.object({
  otp: z.string().length(6, "Mã OTP gồm 6 chữ số"),
  emailOrPhone: z.string(),
});
export type OtpVerificationFormData = z.infer<typeof otpVerificationSchema>;

export const forgotPasswordSchema = z.object({
  email: z.string().email("Vui lòng nhập địa chỉ email hợp lệ"),
});
export type ForgotPasswordFormData = z.infer<typeof forgotPasswordSchema>;

export const resetPasswordSchema = z.object({
  otp: z.string().length(6, "Mã OTP gồm 6 chữ số"),
  newPassword: z.string().min(6, "Mật khẩu mới tối thiểu 6 ký tự"),
  confirmNewPassword: z.string().min(6, "Vui lòng xác nhận lại mật khẩu mới"),
}).refine((data) => data.newPassword === data.confirmNewPassword, {
  message: "Mật khẩu xác nhận không khớp",
  path: ["confirmNewPassword"],
});
export type ResetPasswordFormData = z.infer<typeof resetPasswordSchema>;

/**
 * ============================================================================
 * ADDRESS & GEOLOCATION SCHEMAS
 * ============================================================================
 */
export const addressSchema = z.object({
  recipientName: z.string().min(2, "Tên người nhận tối thiểu 2 ký tự"),
  phoneNumber: z.string().regex(/^(0|\+84)[3|5|7|8|9][0-9]{8}$/, "Số điện thoại không hợp lệ"),
  streetAddress: z.string().min(5, "Số nhà, tên đường tối thiểu 5 ký tự"),
  province: z.string().min(1, "Vui lòng chọn Tỉnh/Thành phố"),
  district: z.string().min(1, "Vui lòng chọn Quận/Huyện"),
  ward: z.string().min(1, "Vui lòng chọn Phường/Xã"),
  isDefault: z.boolean().default(false),
  latitude: z.number().optional(),
  longitude: z.number().optional(),
});
export type AddressFormData = z.infer<typeof addressSchema>;

/**
 * ============================================================================
 * CART & CHECKOUT SCHEMAS
 * ============================================================================
 */
export const checkoutSchema = z.object({
  addressId: z.number().positive("Vui lòng chọn địa chỉ giao hàng"),
  paymentMethod: z.enum(["COD", "WALLET", "VNPAY", "SEPAY", "MOMO", "ZALOPAY"]),
  voucherCode: z.string().optional(),
  note: z.string().max(255, "Ghi chú không quá 255 ký tự").optional(),
});
export type CheckoutFormData = z.infer<typeof checkoutSchema>;

export const voucherApplySchema = z.object({
  code: z.string().min(3, "Mã voucher không hợp lệ").max(30),
  orderTotal: z.number().nonnegative(),
});
export type VoucherApplyFormData = z.infer<typeof voucherApplySchema>;

/**
 * ============================================================================
 * RESTAURANT & DISH SCHEMAS
 * ============================================================================
 */
export const dishFormSchema = z.object({
  name: z.string().min(2, "Tên món tối thiểu 2 ký tự"),
  description: z.string().optional(),
  price: z.number().min(0, "Giá món không thể âm"),
  originalPrice: z.number().min(0).optional(),
  categoryId: z.number().positive("Vui lòng chọn danh mục"),
  imageUrl: z.string().url("Đường dẫn ảnh không hợp lệ").optional().or(z.literal("")),
  isAvailable: z.boolean().default(true),
});
export type DishFormData = z.infer<typeof dishFormSchema>;

/**
 * ============================================================================
 * DRIVER & VEHICLE SCHEMAS
 * ============================================================================
 */
export const driverProfileSchema = z.object({
  fullName: z.string().min(2, "Họ tên tối thiểu 2 ký tự"),
  idCardNumber: z.string().length(12, "Số CCCD phải gồm 12 chữ số"),
  licensePlate: z.string().min(5, "Biển số xe không hợp lệ"),
  vehicleType: z.enum(["MOTORBIKE", "ELECTRIC_BIKE"]),
});
export type DriverProfileFormData = z.infer<typeof driverProfileSchema>;

export const driverLocationUpdateSchema = z.object({
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  heading: z.number().min(0).max(360).optional(),
  speed: z.number().nonnegative().optional(),
  timestamp: z.number().optional(),
});
export type DriverLocationUpdate = z.infer<typeof driverLocationUpdateSchema>;
