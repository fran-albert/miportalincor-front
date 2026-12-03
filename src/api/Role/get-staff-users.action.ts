import { apiIncorHC } from "@/services/axiosConfig";

export interface StaffUserRole {
  id: number;
  name: string;
}

export interface StaffUser {
  id: string;
  userId: number;
  firstName: string;
  lastName: string;
  email: string;
  userName?: string;
  active?: boolean;
  roles: StaffUserRole[];
}

export interface PaginatedStaffUsers {
  data: StaffUser[];
  total: number;
  page: number;
  limit: number;
}

export interface GetStaffUsersParams {
  page?: number;
  limit?: number;
  search?: string;
  /** Al buscar, incluye también a quien es solo paciente. */
  includePatients?: boolean;
}

export const getStaffUsers = async (
  params: GetStaffUsersParams = {}
): Promise<PaginatedStaffUsers> => {
  const { page = 1, limit = 20, search, includePatients } = params;
  const term = search?.trim();
  const response = await apiIncorHC.get<PaginatedStaffUsers>("/users/staff", {
    params: {
      page,
      limit,
      ...(term ? { search: term } : {}),
      // Sin búsqueda la API lo ignora: no se manda.
      ...(term && includePatients ? { includePatients: true } : {}),
    },
  });
  return response.data;
};
