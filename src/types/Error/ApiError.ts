import { AxiosError } from "axios";

/** Quién es el usuario que ya existe, cuando un alta choca por DNI repetido. */
export interface ExistingUserInfo {
  id: string;
  userName: string;
  firstName: string;
  lastName: string;
  roles: string[];
}

export interface ApiErrorData {
  message?: string;
  code?: string;
  userName?: string;
  existingUser?: ExistingUserInfo;
}

export type ApiError = AxiosError<ApiErrorData>;
