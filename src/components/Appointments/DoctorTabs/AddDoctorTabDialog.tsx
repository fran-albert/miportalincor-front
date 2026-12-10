import { useState, useMemo, useCallback } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Check, Stethoscope } from "lucide-react";
import { cn } from "@/lib/utils";
import { useDoctors } from "@/hooks/Doctor/useDoctors";
import { formatDoctorName } from "@/common/helpers/helpers";
import { Skeleton } from "@/components/ui/skeleton";
import { type DoctorTab } from "@/hooks/Appointments/useDoctorTabs";

interface AddDoctorTabDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Agendas ya abiertas: se pueden elegir igual, y elegirlas las trae al frente. */
  openDoctorIds: number[];
  onSelectDoctor: (doctor: DoctorTab) => void;
}

const normalize = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

export const AddDoctorTabDialog = ({
  open,
  onOpenChange,
  openDoctorIds,
  onSelectDoctor,
}: AddDoctorTabDialogProps) => {
  const [search, setSearch] = useState("");
  const { doctors, isLoading } = useDoctors({ auth: true, fetchDoctors: true });

  const availableDoctors = useMemo(() => {
    if (!search) return doctors;

    const searchLower = normalize(search);
    return doctors.filter((doctor) =>
      normalize(`${doctor.firstName} ${doctor.lastName}`).includes(searchLower)
    );
  }, [doctors, search]);

  const handleSelect = useCallback(
    (doctor: (typeof doctors)[0]) => {
      onSelectDoctor({
        doctorId: Number(doctor.userId),
        doctorName: formatDoctorName(doctor),
      });
      setSearch("");
    },
    [onSelectDoctor]
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Stethoscope className="h-5 w-5" />
            Buscar médico
          </DialogTitle>
          <DialogDescription>
            Escribí el nombre y elegí el médico para ver su agenda.
          </DialogDescription>
        </DialogHeader>

        {isLoading ? (
          <div className="space-y-2">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-40 w-full" />
          </div>
        ) : (
          <Command shouldFilter={false} className="border rounded-lg">
            <CommandInput
              placeholder="Buscar médico..."
              value={search}
              onValueChange={setSearch}
            />
            <CommandList className="max-h-[300px]">
              {availableDoctors.length === 0 ? (
                <CommandEmpty>
                  No se encontraron médicos
                </CommandEmpty>
              ) : (
                <CommandGroup heading="Médicos">
                  {availableDoctors.map((doctor) => (
                    <CommandItem
                      key={doctor.id}
                      value={doctor.userId?.toString() || doctor.id}
                      onSelect={() => handleSelect(doctor)}
                      className="cursor-pointer"
                    >
                      <Check
                        className={cn(
                          "mr-2 h-4 w-4",
                          openDoctorIds.includes(Number(doctor.userId))
                            ? "opacity-100 text-blue-600"
                            : "opacity-0"
                        )}
                        aria-label={
                          openDoctorIds.includes(Number(doctor.userId))
                            ? "Agenda abierta"
                            : undefined
                        }
                      />
                      <div className="flex flex-col">
                        <span className="font-medium">
                          {formatDoctorName(doctor)}
                        </span>
                        {doctor.specialities && doctor.specialities.length > 0 && (
                          <span className="text-xs text-muted-foreground">
                            {doctor.specialities.map((s) => s.name).join(", ")}
                          </span>
                        )}
                      </div>
                    </CommandItem>
                  ))}
                </CommandGroup>
              )}
            </CommandList>
          </Command>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default AddDoctorTabDialog;
