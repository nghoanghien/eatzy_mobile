import { z } from "zod";

export const emailVerificationSchema = z.object({
  email: z.string().min(1, "Enter your email").email("Enter a valid email address"),
});

export const otpSchema = z.object({
  otp: z.string().length(6, "The code has 6 digits"),
});

export const userInfoSchema = z
  .object({
    fullName: z.string().min(1, "Enter your full name").min(2, "Use at least 2 characters"),
    dateOfBirth: z
      .string()
      .min(1, "Enter your date of birth")
      .refine((date) => {
        const [day, month, year] = date.split("/").map(Number);
        const birthDate = new Date(year, month - 1, day);
        const today = new Date();
        const age = today.getFullYear() - birthDate.getFullYear();
        const monthDiff = today.getMonth() - birthDate.getMonth();

        if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
          return age - 1 >= 16;
        }
        return age >= 16;
      }, "You must be at least 16 years old"),
    phoneNumber: z
      .string()
      .min(1, "Enter your phone number")
      .regex(/^(0[3|5|7|8|9])+([0-9]{8})$/, "Enter a valid phone number"),
    password: z.string().min(1, "Enter your password").min(6, "Use at least 6 characters"),
    confirmPassword: z.string().min(1, "Repeat your password"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "The passwords are not the same",
    path: ["confirmPassword"],
  });

export type EmailVerificationData = z.infer<typeof emailVerificationSchema>;
export type OTPData = z.infer<typeof otpSchema>;
export type UserInfoData = z.infer<typeof userInfoSchema>;