import { useEffect, useState } from "react";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Loader2, Globe, UserCog, Info } from "lucide-react";
import { useDoctorBookingSettings } from "@/hooks/DoctorBookingSettings/useDoctorBookingSettings";
import { useDoctorBookingSettingsMutation } from "@/hooks/DoctorBookingSettings/useDoctorBookingSettingsMutation";
import { useToast } from "@/hooks/use-toast";

interface BookingSettingsToggleProps {
  doctorId: number;
}

export const BookingSettingsToggle = ({ doctorId }: BookingSettingsToggleProps) => {
  const { toast } = useToast();
  const { settings, allowOnlineBooking, isLoading } = useDoctorBookingSettings({ doctorId });
  const { updateSettings, isUpdating } = useDoctorBookingSettingsMutation();
  const savedNotice = settings?.bookingNotice ?? "";
  const [notice, setNotice] = useState(savedNotice);

  useEffect(() => {
    setNotice(savedNotice);
  }, [savedNotice]);

  const noticeChanged = notice.trim() !== savedNotice.trim();

  const handleSaveNotice = async () => {
    const text = notice.trim();
    try {
      await updateSettings.mutateAsync({
        doctorId,
        dto: { bookingNotice: text || null },
      });
      toast({
        title: text ? "Aviso guardado" : "Aviso quitado",
        description: text
          ? "Los pacientes lo ven al sacar turno con este profesional"
          : "Los pacientes ya no ven ningún aviso al reservar",
      });
    } catch {
      toast({
        title: "Error",
        description: "No se pudo guardar el aviso",
      });
    }
  };

  const handleToggleOnlineBooking = async (checked: boolean) => {
    try {
      await updateSettings.mutateAsync({
        doctorId,
        dto: { allowOnlineBooking: checked }
      });
      toast({
        title: checked ? "Turnos online habilitados" : "Turnos online deshabilitados",
        description: checked
          ? "Los pacientes pueden reservar turnos desde la web"
          : "Solo la secretaría puede asignar turnos a este profesional",
      });
    } catch {
      toast({
        title: "Error",
        description: "No se pudo actualizar la configuración",
      });
    }
  };

  const handleToggleSelfManage = async (checked: boolean) => {
    try {
      await updateSettings.mutateAsync({
        doctorId,
        dto: { canSelfManageSchedule: checked }
      });
      toast({
        title: checked ? "Autogestión habilitada" : "Autogestión deshabilitada",
        description: checked
          ? "El médico puede gestionar sus turnos, horarios y ausencias"
          : "Solo la secretaría/administrador puede gestionar turnos y horarios",
      });
    } catch {
      toast({
        title: "Error",
        description: "No se pudo actualizar la configuración",
      });
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center gap-2 py-2">
        <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
        <span className="text-sm text-muted-foreground">Cargando configuración...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Globe className="h-5 w-5 text-muted-foreground" />
          <div className="space-y-0.5">
            <Label htmlFor="allow-online-booking" className="text-base font-medium">
              Permitir turnos online
            </Label>
            <p className="text-sm text-muted-foreground">
              {allowOnlineBooking
                ? "Los pacientes pueden reservar turnos desde la web"
                : "Solo la secretaría puede asignar turnos"}
            </p>
          </div>
        </div>
        <Switch
          id="allow-online-booking"
          checked={allowOnlineBooking}
          onCheckedChange={handleToggleOnlineBooking}
          disabled={isUpdating}
        />
      </div>

      <Separator />

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <UserCog className="h-5 w-5 text-muted-foreground" />
          <div className="space-y-0.5">
            <Label htmlFor="can-self-manage" className="text-base font-medium">
              Autogestión de Agenda
            </Label>
            <p className="text-sm text-muted-foreground">
              {settings?.canSelfManageSchedule
                ? "El médico puede gestionar sus turnos, horarios y ausencias"
                : "Solo la secretaría/administrador puede gestionar la agenda"}
            </p>
          </div>
        </div>
        <Switch
          id="can-self-manage"
          checked={settings?.canSelfManageSchedule ?? false}
          onCheckedChange={handleToggleSelfManage}
          disabled={isUpdating}
        />
      </div>

      <Separator />

      <div className="space-y-3">
        <div className="flex items-center gap-3">
          <Info className="h-5 w-5 text-muted-foreground" />
          <div className="space-y-0.5">
            <Label htmlFor="booking-notice" className="text-base font-medium">
              Aviso al paciente al reservar
            </Label>
            <p className="text-sm text-muted-foreground">
              El paciente lo ve al elegir este profesional y al confirmar el turno, en la web y en el portal
            </p>
          </div>
        </div>
        <Textarea
          id="booking-notice"
          value={notice}
          onChange={(e) => setNotice(e.target.value)}
          maxLength={300}
          rows={2}
          placeholder="Ej.: Atención solo particular (sin obra social)."
          disabled={isUpdating}
        />
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs text-muted-foreground">{notice.length}/300</span>
          <Button
            type="button"
            size="sm"
            onClick={handleSaveNotice}
            disabled={isUpdating || !noticeChanged}
          >
            Guardar aviso
          </Button>
        </div>
      </div>
    </div>
  );
};
