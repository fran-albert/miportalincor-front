import PatientInformation from "@/components/Patients/Dashboard/Patient-Information";
import { Patient } from "@/types/Patient/Patient";
import PatientModules from "@/components/Patients/Modules";
import { StatsCards } from "@/components/Patients/Dashboard/StatsCards";
import { useNavigate } from "react-router-dom";
import { usePatientStats } from "@/hooks/Patient/usePatientStats";
import useUserRole from "@/hooks/useRoles";
import { isPediatricPatient } from "@/components/PediatricGrowth/growth.utils";

export default function PatientDashboard({ patient }: { patient: Patient }) {
  const navigate = useNavigate();
  const { session } = useUserRole();

  const { stats, isLoading: isLoadingStats } = usePatientStats({
    userId: patient.userId,
    isAuthenticated: !!session,
  });

  const handleHistoriaClinicaClick = () => {
    navigate(`/pacientes/${patient.slug}/historia-clinica`);
  };

  const handleEstudiosClick = () => {
    navigate(`/pacientes/${patient.slug}/estudios`);
  };

  const handleControlNutricionalClick = () => {
    navigate(`/pacientes/${patient.slug}/control-nutricional`);
  };

  const handleCitasMedicasClick = () => {
    navigate(`/pacientes/${patient.slug}/turnos`);
  };

  const handleChequeosPeriodicosClick = () => {
    navigate(`/pacientes/${patient.slug}/chequeos-periodicos`);
  };

  const handleCartonVerdeClick = () => {
    navigate(`/pacientes/${patient.slug}/carton-verde`);
  };

  const handleVacunacionClick = () => {
    navigate(`/pacientes/${patient.slug}/vacunacion`);
  };

  const handleControlPresionClick = () => {
    navigate(`/pacientes/${patient.slug}/control-presion`);
  };

  const handlePediatriaClick = () => {
    navigate(`/pacientes/${patient.slug}/pediatria`);
  };

  return (
    <div className="space-y-6">
      {/* Header del Paciente */}
      <PatientInformation patient={patient} />

      {/* Estadísticas */}
      <StatsCards
        patientSlug={patient.slug || ''}
        stats={stats}
        isLoading={isLoadingStats}
      />

      {/* Módulos de Acceso */}
      <PatientModules
        onHistoriaClinicaClick={handleHistoriaClinicaClick}
        onEstudiosClick={handleEstudiosClick}
        onControlNutricionalClick={handleControlNutricionalClick}
        onCitasMedicasClick={handleCitasMedicasClick}
        onChequeosPeriodicosClick={handleChequeosPeriodicosClick}
        onCartonVerdeClick={handleCartonVerdeClick}
        onVacunacionClick={handleVacunacionClick}
        onControlPresionClick={handleControlPresionClick}
        onPediatriaClick={handlePediatriaClick}
        isPediatric={isPediatricPatient(patient.birthDate)}
        totalStudies={stats.totalStudies}
      />
    </div>
  );
}
