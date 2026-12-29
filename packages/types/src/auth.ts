import type { AdminArea } from "./admin";
import { IBackendRes, Role } from "./backend";

export interface IReqLoginDTO {
  username: string;
  password: string;
}

export interface IResLoginDTO {
  access_token: string;
  user: IUserLogin;
}

export interface IUserLogin {
  id: number;
  email: string;
  name: string;
  phone?: string;
  role: Role;
  /** Only for an admin; none from a server that does not know them yet. */
  adminAreas?: AdminArea[];
}

export interface IUserGetAccount {
  user: IUserLogin;
}
