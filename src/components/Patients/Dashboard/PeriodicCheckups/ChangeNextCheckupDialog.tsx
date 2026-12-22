import { useState } from "react";
import { Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useUpdatePatientSchedule } from "@/hooks/Periodic-Checkup";
import { useToastContext } from "@/hooks/Toast/toast-context";
import { PatientCheckupSchedule } from "@/types/Periodic-Checkup/PeriodicCheckup";

interface ChangeNextCheckupDialogProps {
  schedule: PatientCheckupSchedule;
  patientId: number;
  onClose: () => void;
}

export function ChangeNextCheckupDialog({
  schedule,
  patientId,
  onClose,
}: ChangeNextCheckupDialogProps) {
  const { mutateAsync: updateSchedule, isPending } = useUpdatePatientSchedule(patientId);
  const { showSuccess, showError } = useToastContext();
  const [nextDueDate, setNextDueDate] = useState(schedule.nextDueDate);

  const handleSubmit = async () => {
    try {
      await updateSchedule({ id: schedule.id, dto: { nextDueDate } });
      showSuccess("Próximo chequeo actualizado");
      onClose();
    } catch {
      showError("Error al cambiar la fecha");
    }
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Cambiar próximo chequeo</DialogTitle>
          <DialogDescription>{schedule.checkupType?.name}</DialogDescription>
        </DialogHeader>
        <div className="space-y-2 py-4">
          <Label htmlFor="next-checkup-date">Próximo chequeo</Label>
          <Input
            id="next-checkup-date"
            type="date"
            value={nextDueDate}
            onChange={(e) => setNextDueDate(e.target.value)}
          />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <Button onClick={handleSubmit} disabled={isPending || !nextDueDate}>
            {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Guardar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
