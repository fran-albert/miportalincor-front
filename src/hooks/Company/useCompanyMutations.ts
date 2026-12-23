import { createCompany } from "@/api/Company/create-company.action";
import { deleteCompany } from "@/api/Company/delete-company.action";
import { updateCompany } from "@/api/Company/update-company.action";
import { UpdateCompanyDto } from "@/types/Company/Company";
import { useMutation, useQueryClient } from "@tanstack/react-query";


export const useCompanyMutations = () => {
    const queryClient = useQueryClient();

    const addCompanyMutations = useMutation({
        mutationFn: createCompany,
        onSuccess: (company, variables, context) => {
            queryClient.invalidateQueries({ queryKey: ['companies'] });
            console.log("company created", company, variables, context);
        },

        onError: (error, variables, context) => {
            console.log("Error creating blodTest", error, variables, context);
        },
    });

    const updateCompanyMutations = useMutation({
        mutationFn: ({ id, company }: { id: number; company: UpdateCompanyDto }) => updateCompany(id, company),
        onSuccess: (company, { id }) => {
            queryClient.setQueryData(['company', id], company);
            queryClient.invalidateQueries({ queryKey: ['companies'] });
        },
        onError: (error) => {
            console.error("Error updating company", error);
        },
    });

    const deleteCompanyMutations = useMutation({
        mutationFn: (id: number) => deleteCompany(id),
        onSuccess: (company, variables, context) => {
            queryClient.invalidateQueries({ queryKey: ['companies'] })
            console.log("blodTest deleted", company, variables, context);
        },
        onError: (error, variables, context) => {
            console.log("Error deleting blodTest", error, variables, context);
        },
    });

    return { addCompanyMutations, updateCompanyMutations, deleteCompanyMutations };
};
