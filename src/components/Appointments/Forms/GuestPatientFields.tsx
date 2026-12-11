import { UserPlus, X } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { GuestContact } from "./guest-contact";

interface GuestPatientFieldsProps {
  documentNumber: string;
  value: GuestContact;
  onChange: (value: GuestContact) => void;
  onCancel: () => void;
}

/** Los datos de una paciente sin cuenta: los mismos en el turno común y en el control. */
export const GuestPatientFields = ({
  documentNumber,
  value,
  onChange,
  onCancel,
}: GuestPatientFieldsProps) => {
  const set = (field: keyof GuestContact) =>
    (e: React.ChangeEvent<HTMLInputElement>) =>
      onChange({ ...value, [field]: e.target.value });

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <Label>Paciente (Invitado)</Label>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onCancel}
          className="text-purple-600 hover:text-purple-800 hover:bg-purple-100 h-7 px-2"
        >
          <X className="h-3 w-3 mr-1" />
          Cancelar
        </Button>
      </div>
      <div className="flex items-center gap-2 p-2 bg-purple-50 border border-purple-200 rounded-md">
        <UserPlus className="h-4 w-4 text-purple-600" />
        <span className="text-sm font-medium text-purple-900">DNI: {documentNumber}</span>
        <Badge className="bg-purple-100 text-purple-800 border-purple-300 text-xs">
          INVITADO
        </Badge>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1">
          <Label htmlFor="guestFirstName" className="text-sm">Nombre *</Label>
          <Input
            id="guestFirstName"
            placeholder="Nombre"
            value={value.firstName}
            onChange={set("firstName")}
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="guestLastName" className="text-sm">Apellido *</Label>
          <Input
            id="guestLastName"
            placeholder="Apellido"
            value={value.lastName}
            onChange={set("lastName")}
          />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1">
          <Label htmlFor="guestPhone" className="text-sm">Telefono *</Label>
          <Input
            id="guestPhone"
            placeholder="Telefono"
            value={value.phone}
            onChange={set("phone")}
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="guestEmail" className="text-sm">Email (opcional)</Label>
          <Input
            id="guestEmail"
            type="email"
            placeholder="Email"
            value={value.email}
            onChange={set("email")}
          />
        </div>
      </div>
    </div>
  );
};
