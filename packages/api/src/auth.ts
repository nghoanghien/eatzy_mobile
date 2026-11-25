import { http } from "./http";
import { IBackendRes, IReqLoginDTO, IResLoginDTO, IUserGetAccount } from "../../types/src";

// Auth API Endpoints
export const authApi = {
  register: (data: { name: string; email: string; password: string; phoneNumber?: string; age?: number }) =>
    http.post('/api/v1/auth/register', data) as unknown as Promise<IBackendRes<{ id: number; name: string; email: string }>>,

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
