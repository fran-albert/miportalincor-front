import { Info } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";

interface BookingNoticeProps {
  notice?: string | null;
}

/**
 * Aviso del profesional que el paciente tiene que leer antes de reservar
 * (por ejemplo, que atiende solo particular). Lo carga secretaría.
 */
export function BookingNotice({ notice }: BookingNoticeProps) {
  const text = notice?.trim();
  if (!text) return null;

  return (
    <Alert data-testid="booking-notice" className="border-amber-300 bg-white">
      <Info className="h-4 w-4 !text-amber-600" aria-hidden />
      <AlertDescription className="whitespace-pre-line text-slate-800">
        {text}
      </AlertDescription>
    </Alert>
  );
}
