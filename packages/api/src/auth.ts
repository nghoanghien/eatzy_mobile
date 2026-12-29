import { http } from "./http";
import { IBackendRes, IReqLoginDTO, IResLoginDTO, IUserGetAccount } from "../../types/src";

// Auth API Endpoints
export const authApi = {
  register: (data: { name: string; email: string; password: string; phoneNumber?: string; age?: number }) =>
    http.post('/api/v1/auth/register', data) as unknown as Promise<IBackendRes<{ id: number; name: string; email: string }>>,

  /** An account to apply with: it can sign in once the email address is confirmed. */
  registerDriver: (data: { email: string; password: string }) =>
    http.post('/api/v1/auth/register/driver', data) as unknown as Promise<IBackendRes<{ id: number; email: string }>>,

  /** Sends a code to the address, when it has an account. The answer is the same when it has none. */
  forgotPassword: (email: string) =>
    http.post('/api/v1/auth/password/forgot', { email }) as unknown as Promise<IBackendRes<{ resendAfterSeconds?: number }>>,

  checkPasswordCode: (email: string, code: string) =>
    http.post('/api/v1/auth/password/check', { email, code }) as unknown as Promise<IBackendRes<unknown>>,

  resetPassword: (email: string, code: string, newPassword: string) =>
    http.post('/api/v1/auth/password/reset', { email, code, newPassword }) as unknown as Promise<IBackendRes<unknown>>,

  changePassword: (currentPassword: string, newPassword: string) =>
    http.post('/api/v1/auth/password/change', { currentPassword, newPassword }) as unknown as Promise<IBackendRes<unknown>>,

  verifyEmailOtp: async (email: string, otpCode: string) => {
    const response = await http.post('/api/v1/email/verify-otp', { email, otpCode }) as unknown as IBackendRes<{ success: boolean }>;
    if (response.data?.success !== true) throw new Error('Email verification was not confirmed');
  },

  resendVerification: (email: string) => http.post('/api/v1/email/resend', { email }),

  login: (data: IReqLoginDTO) => {
    return http.post<IBackendRes<IResLoginDTO>>('/api/v1/auth/login', data) as unknown as Promise<IBackendRes<IResLoginDTO>>;
  },

  logout: () => {
    return http.post<IBackendRes<void>>('/api/v1/auth/logout') as unknown as Promise<IBackendRes<void>>;
  },

  getAccount: () => {
    return http.get<IBackendRes<IUserGetAccount>>('/api/v1/auth/account') as unknown as Promise<IBackendRes<IUserGetAccount>>;
  },

  refreshToken: () => {
    return http.get<IBackendRes<IResLoginDTO>>('/api/v1/auth/refresh') as unknown as Promise<IBackendRes<IResLoginDTO>>;
  }
};
