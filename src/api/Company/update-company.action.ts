import { apiLaboral } from "@/services/axiosConfig";
import { Company, UpdateCompanyDto } from "@/types/Company/Company";

export const updateCompany = async (id: number, values: UpdateCompanyDto) => {
    const { data } = await apiLaboral.patch<Company>(`company/${id}`, values);
    return data;
}
