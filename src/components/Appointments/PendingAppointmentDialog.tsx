import { format, parseISO } from "date-fns";
import { es } from "date-fns/locale";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  secretaryWhatsappUrl,
  withArticle,
  type PendingAppointmentNearby,
} from "./pendingAppointmentNearby";

interface PendingAppointmentDialogProps {
  pending: PendingAppointmentNearby;
  doctorLabel: string;
  newDate: Date;
  newTime: string;
  isChanging: boolean;
  error: string | null;
  onChange: () => void;
  onKeep: () => void;
  onPickAnother: () => void;
}

const formatDay = (date: Date): string => {
  const text = format(date, "EEEE d 'de' MMMM", { locale: es });
  return text.charAt(0).toUpperCase() + text.slice(1);
};

const Turn = ({ label, value }: { label: string; value: string }) => (
  <div className="p-4">
    <p className="text-sm text-muted-foreground">{label}</p>
    <p className="font-medium">{value}</p>
  </div>
);

export function PendingAppointmentDialog({
  pending,
  doctorLabel,
  newDate,
  newTime,
  isChanging,
  error,
  onChange,
  onKeep,
  onPickAnother,
}: PendingAppointmentDialogProps) {
  const { canReschedule } = pending;
  const currentTurn = `Hola, tengo un turno con ${withArticle(doctorLabel)} el ${formatDay(
    parseISO(pending.date),
  ).toLowerCase()} a las ${pending.hour.slice(0, 5)}`;

  return (
    <AlertDialog open>
      <AlertDialogContent>
        <AlertDialogHeader className="text-left">
          <AlertDialogTitle>
            Ya tenés un turno con {withArticle(doctorLabel)}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {canReschedule
              ? "¿Querés cambiarlo por el nuevo?"
              : "Para cambiarlo, comunicate con la secretaría."}
          </AlertDialogDescription>
        </AlertDialogHeader>

        <div className="divide-y rounded-lg border">
          <Turn
            label="El que tenés"
            value={`${formatDay(parseISO(pending.date))}, ${pending.hour.slice(0, 5)} hs`}
          />
          {canReschedule && (
            <Turn
              label="El nuevo"
              value={`${formatDay(newDate)}, ${newTime.slice(0, 5)} hs`}
            />
          )}
        </div>

        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error} Seguís con el turno que tenías.
          </p>
        )}

        {canReschedule && (
          <p className="text-sm text-muted-foreground">
            Si necesitás los dos,{" "}
            <a
              href={secretaryWhatsappUrl(
                `${currentTurn} y necesito sacar otro sin perder ese.`,
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="underline underline-offset-4"
            >
              comunicate con la secretaría
            </a>
            .
          </p>
        )}

        <AlertDialogFooter className="gap-2 sm:space-x-0">
          <Button
            type="button"
            variant="outline"
            onClick={onKeep}
            disabled={isChanging}
          >
            {canReschedule ? "Dejar el que tengo" : "Entendido"}
          </Button>
          {!canReschedule && (
            <Button asChild className="bg-greenPrimary hover:bg-greenPrimary/90">
              <a
                href={secretaryWhatsappUrl(`${currentTurn} y quiero cambiarlo.`)}
                target="_blank"
                rel="noopener noreferrer"
              >
                Escribir a la secretaría
              </a>
            </Button>
          )}
          {canReschedule && (
            <Button
              type="button"
              className="bg-greenPrimary hover:bg-greenPrimary/90"
              onClick={error ? onPickAnother : onChange}
              disabled={isChanging}
            >
              {isChanging
                ? "Cambiando..."
                : error
                  ? "Elegir otro horario"
                  : "Cambiar mi turno"}
            </Button>
          )}
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
