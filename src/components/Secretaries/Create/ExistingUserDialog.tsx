import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Loader2, UserCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { assignRoleToUser } from "@/api/Role/assign-role.action";
import { formatDni } from "@/common/helpers/helpers";
import { useRoles } from "@/hooks/Role/useRoles";
import { useToastContext } from "@/hooks/Toast/toast-context";
import { ApiError, ExistingUserInfo } from "@/types/Error/ApiError";

const SECRETARY_ROLE_NAME = "Secretaria";

interface Props {
  user: ExistingUserInfo | null;
  onClose: () => void;
  onAssigned: () => void;
}

/**
 * El DNI del alta ya pertenece a alguien cargado (típicamente un paciente):
 * en vez de rechazar el alta, ofrece darle el rol de secretaria.
 */
export default function ExistingUserDialog({ user, onClose, onAssigned }: Props) {
  const queryClient = useQueryClient();
  const { roles, isLoading: rolesLoading } = useRoles();
  const { showSuccess, showError } = useToastContext();
  const [isAssigning, setIsAssigning] = useState(false);

  if (!user) return null;

  const fullName = `${user.lastName}, ${user.firstName}`;
  const alreadySecretary = user.roles.includes(SECRETARY_ROLE_NAME);
  const secretaryRole = roles.find((role) => role.name === SECRETARY_ROLE_NAME);

  const handleAssign = async () => {
    if (!secretaryRole) return;
    setIsAssigning(true);
    try {
      await assignRoleToUser(user.id, secretaryRole.id);
      queryClient.invalidateQueries({ queryKey: ["secretaries"] });
      queryClient.invalidateQueries({ queryKey: ["staff-users"] });
      queryClient.invalidateQueries({ queryKey: ["user-roles", user.id] });
      showSuccess(
        "Rol de secretaria asignado",
        `${fullName} ya es secretaria. Entra con su usuario y contraseña de siempre; si tiene el portal abierto, debe cerrar sesión y volver a entrar.`
      );
      onAssigned();
    } catch (error) {
      const apiError = error as ApiError;
      showError(
        "No se pudo asignar el rol",
        apiError.response?.data?.message || "Ha ocurrido un error inesperado"
      );
    } finally {
      setIsAssigning(false);
    }
  };

  return (
    <Dialog open onOpenChange={(open) => !open && !isAssigning && onClose()}>
      <DialogContent className="sm:max-w-md" data-testid="existing-user-dialog">
        <DialogHeader>
          <DialogTitle>
            {alreadySecretary
              ? "Esta persona ya es secretaria"
              : "Esta persona ya está cargada en Incor"}
          </DialogTitle>
          <DialogDescription>
            {alreadySecretary
              ? "No hace falta darla de alta de nuevo."
              : "No hace falta cargarla de nuevo: se le puede dar el rol de secretaria. Conserva su usuario, su contraseña y su ficha de paciente."}
          </DialogDescription>
        </DialogHeader>

        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <p className="text-sm font-medium">{fullName}</p>
          <p className="text-xs text-muted-foreground">
            D.N.I. {formatDni(String(user.userName))}
          </p>
          <div className="mt-2 flex flex-wrap gap-1">
            {user.roles.map((role) => (
              <Badge key={role} variant="outline" className="text-xs">
                {role}
              </Badge>
            ))}
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={isAssigning}>
            {alreadySecretary ? "Cerrar" : "Cancelar"}
          </Button>
          {!alreadySecretary && (
            <Button
              className="bg-greenPrimary hover:bg-greenPrimary/90 text-white"
              onClick={handleAssign}
              disabled={isAssigning || rolesLoading || !secretaryRole}
            >
              {isAssigning ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <UserCheck className="mr-2 h-4 w-4" />
              )}
              Darle el rol de secretaria
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
