import useUserRole from "@/hooks/useRoles";
import {
  Baby,
  Calendar,
  CalendarCheck,
  ClipboardPlus,
  FileImage,
  HeartPulse,
  Pill,
  Stethoscope,
  Syringe,
} from "lucide-react";
import { ModuleCard } from "@/components/shared/ModuleCard";
import { useMyGreenCardServiceEnabled } from "@/hooks/Doctor-Services/useDoctorServices";

interface PatientModulesProps {
  onHistoriaClinicaClick: () => void;
  onEstudiosClick: () => void;
  onControlNutricionalClick?: () => void;
  onCitasMedicasClick?: () => void;
  onChequeosPeriodicosClick?: () => void;
  onCartonVerdeClick?: () => void;
  onVacunacionClick?: () => void;
  onControlPresionClick?: () => void;
  onPediatriaClick?: () => void;
  /** Menor de 19 años: aparece «Pediatría — Crecimiento». */
  isPediatric?: boolean;
  totalStudies?: number;
}

export default function PatientModules({
  onHistoriaClinicaClick,
  onEstudiosClick,
  onControlNutricionalClick,
  onCitasMedicasClick,
  onChequeosPeriodicosClick,
  onCartonVerdeClick,
  onVacunacionClick,
  onControlPresionClick,
  onPediatriaClick,
  isPediatric = false,
  totalStudies,
}: PatientModulesProps) {
  const { isDoctor, isSecretary, isAdmin } = useUserRole();
  const { isServiceEnabled: hasGreenCardService } = useMyGreenCardServiceEnabled();

  const modules = [
    {
      title: "Historia Clínica",
      description: "Accede al historial médico completo del paciente",
      icon: Stethoscope,
      gradient: "bg-gradient-to-br from-greenPrimary to-teal-600",
      onClick: onHistoriaClinicaClick,
      visible: isDoctor,
    },
    {
      title: "Control Nutricional",
      description: "Gestiona el plan nutricional y seguimiento del paciente",
      icon: ClipboardPlus,
      gradient: "bg-gradient-to-br from-orange-500 to-orange-600",
      onClick: onControlNutricionalClick || (() => {}),
      visible: isDoctor,
    },
    {
      title: "Cartón Verde",
      description: "Gestiona la medicación habitual del paciente",
      icon: Pill,
      gradient: "bg-gradient-to-br from-green-500 to-green-600",
      onClick: onCartonVerdeClick || (() => {}),
      visible: isDoctor && hasGreenCardService,
    },
    {
      title: "Vacunación",
      description: "Carnet, vacunas aplicadas y pendientes",
      icon: Syringe,
      gradient: "bg-gradient-to-br from-sky-500 to-cyan-600",
      onClick: onVacunacionClick || (() => {}),
      visible: isDoctor,
    },
    {
      title: "Control de Presión",
      description: "Controles de presión arterial tomados en la clínica",
      icon: HeartPulse,
      gradient: "bg-gradient-to-br from-indigo-500 to-indigo-600",
      onClick: onControlPresionClick || (() => {}),
      visible: isDoctor || isSecretary || isAdmin,
    },
    {
      title: "Pediatría — Crecimiento",
      description: "Peso, talla y perímetro cefálico con percentiles OMS y SAP",
      icon: Baby,
      gradient: "bg-gradient-to-br from-cyan-600 to-teal-700",
      onClick: onPediatriaClick || (() => {}),
      visible: isPediatric && (isDoctor || isSecretary || isAdmin),
    },
    {
      title: "Estudios e Imágenes",
      description: "Visualiza laboratorios, radiografías y otros estudios",
      icon: FileImage,
      gradient: "bg-gradient-to-br from-blue-500 to-blue-600",
      onClick: onEstudiosClick,
      visible: true,
      badge: totalStudies,
    },
    {
      title: "Citas Médicas",
      description: "Programar y gestionar citas del paciente",
      icon: Calendar,
      gradient: "bg-gradient-to-br from-purple-500 to-purple-600",
      onClick: onCitasMedicasClick || (() => {}),
      visible: true,
    },
    {
      title: "Chequeos Periódicos",
      description: "Controles médicos programados del paciente",
      icon: CalendarCheck,
      gradient: "bg-gradient-to-br from-rose-500 to-rose-600",
      onClick: onChequeosPeriodicosClick || (() => {}),
      visible: isDoctor,
    },
  ];

  const visibleModules = modules.filter((module) => module.visible);

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Módulos del Paciente</h2>
        <p className="text-gray-600">Accede a la información y servicios del paciente</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {visibleModules.map((module, index) => (
          <ModuleCard
            key={index}
            title={module.title}
            description={module.description}
            icon={module.icon}
            gradient={module.gradient}
            onClick={module.onClick}
            index={index}
            badge={module.badge}
            disabled={"disabled" in module && Boolean(module.disabled)}
            comingSoon={"comingSoon" in module && Boolean((module as { comingSoon?: boolean }).comingSoon)}
          />
        ))}
      </div>
    </div>
  );
}
