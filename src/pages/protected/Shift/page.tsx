import { Helmet } from "react-helmet-async";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Calendar, FlaskConical, RefreshCcw, Users } from "lucide-react";
import {
  BigCalendar,
  CreateAppointmentDialog,
  CreateOverturnDialog,
} from "@/components/Appointments";
import { QuickBookAppointmentSheet } from "@/components/Appointments/QuickBook";
import { DoctorTabsContainer } from "@/components/Appointments/DoctorTabs";
import { QueuePanel } from "@/components/Queue";
import { PageHeader } from "@/components/PageHeader";
import { useQueryClient } from "@tanstack/react-query";
import useUserRole from "@/hooks/useRoles";
import { useCanSelfManageSchedule } from "@/hooks/DoctorBookingSettings";
import { useMyReportedAgendas } from "@/hooks/Doctor/useMyReportedAgendas";
import { useState } from "react";
import "@/components/Appointments/Calendar/big-calendar.css";

const ShiftsPage = () => {
  const queryClient = useQueryClient();
  const { isDoctor, isAdmin, isSecretary, isLaboratory } = useUserRole();
  // Un médico que además es admin/secretaria opera la agenda completa, no solo la suya
  const isPureDoctor = isDoctor && !isAdmin && !isSecretary;
  // El rol Laboratorio acota la vista a su cola aunque también sea Secretaria
  const isLaboratoryOnly = isLaboratory && !isAdmin;
  const { canSelfManage, doctorId } = useCanSelfManageSchedule();
  const { reportedAgendas } = useMyReportedAgendas({ enabled: isPureDoctor });
  const [isQuickBookOpen, setIsQuickBookOpen] = useState(false);

  const handleRefresh = () => {
    queryClient.invalidateQueries({ queryKey: ['appointments'] });
    queryClient.invalidateQueries({ queryKey: ['overturns'] });
    queryClient.invalidateQueries({ queryKey: ['waitingList'] });
    queryClient.invalidateQueries({ queryKey: ['doctorTodayAppointments'] });
    queryClient.invalidateQueries({ queryKey: ['doctorTodayOverturns'] });
    queryClient.invalidateQueries({ queryKey: ['doctorAgenda'] });
    queryClient.invalidateQueries({ queryKey: ['doctorDashboard'] });
  };

  const breadcrumbItems = [
    { label: "Inicio", href: "/inicio" },
    { label: isPureDoctor && canSelfManage ? "Gestión de Turnos" : isPureDoctor ? "Mis Turnos" : "Turnos" },
  ];

  const headerActions = (
    <div className="flex items-center gap-2 flex-wrap">
      {(!isPureDoctor || canSelfManage) && (
        <>
          <Button
            variant="outline"
            onClick={() => setIsQuickBookOpen(true)}
            className="shadow-sm hover:shadow-md transition-shadow"
          >
            <Calendar className="mr-2 h-4 w-4" />
            Buscar turno libre
          </Button>
          <CreateAppointmentDialog fixedDoctorId={isPureDoctor && canSelfManage ? doctorId : undefined} allowGuestCreation={!isPureDoctor || canSelfManage} />
          <CreateOverturnDialog fixedDoctorId={isPureDoctor && canSelfManage ? doctorId : undefined} allowGuestCreation={!isPureDoctor || canSelfManage} />
        </>
      )}
      <Button
        variant="outline"
        size="icon"
        onClick={handleRefresh}
        className="shadow-sm hover:shadow-md transition-shadow"
      >
        <RefreshCcw className="h-4 w-4" />
      </Button>
    </div>
  );

  if (isLaboratoryOnly) {
    return (
      <div className="min-w-0 space-y-6 overflow-x-hidden p-6">
        <Helmet>
          <title>Laboratorio</title>
        </Helmet>

        <PageHeader
          breadcrumbItems={[
            { label: "Inicio", href: "/inicio" },
            { label: "Laboratorio" },
          ]}
          title="Laboratorio"
          description="Pacientes anunciados en el tótem para extracción"
          icon={<FlaskConical className="h-6 w-6" />}
        />

        <QueuePanel laboratoryOnly />
      </div>
    );
  }

  return (
    <div className="min-w-0 space-y-6 overflow-x-hidden p-6">
      <Helmet>
        <title>{isPureDoctor ? "Mis Turnos" : "Gestión de Turnos"}</title>
      </Helmet>

      <PageHeader
        breadcrumbItems={breadcrumbItems}
        title={isPureDoctor && canSelfManage ? "Gestión de Turnos" : isPureDoctor ? "Mis Turnos" : "Gestión de Turnos"}
        description={
          isPureDoctor && canSelfManage
            ? "Gestioná tus turnos, crea citas y sobreturnos"
            : isPureDoctor
            ? "Visualización de tus turnos y sobreturnos"
            : "Administración de citas médicas y sobreturnos"
        }
        icon={<Calendar className="h-6 w-6" />}
        actions={headerActions}
      />

      {/* Content: diferentes vistas según rol */}
      {isPureDoctor && reportedAgendas.length > 0 ? (
        <Tabs defaultValue="own" className="min-w-0 flex-1 overflow-x-hidden">
          <TabsList className="inline-flex h-12 items-center justify-center rounded-xl bg-gray-100 p-1.5">
            <TabsTrigger
              value="own"
              className="inline-flex items-center justify-center gap-2 rounded-lg px-6 py-2.5 text-sm font-medium transition-all data-[state=active]:bg-white data-[state=active]:text-greenPrimary data-[state=active]:shadow-md"
            >
              Mi agenda
            </TabsTrigger>
            {reportedAgendas.map((agenda) => (
              <TabsTrigger
                key={agenda.doctorId}
                value={`agenda-${agenda.doctorId}`}
                className="inline-flex items-center justify-center gap-2 rounded-lg px-6 py-2.5 text-sm font-medium transition-all data-[state=active]:bg-white data-[state=active]:text-greenPrimary data-[state=active]:shadow-md"
              >
                {agenda.name || "Agenda de equipo"}
              </TabsTrigger>
            ))}
          </TabsList>

          <TabsContent value="own" className="mt-6 min-w-0 overflow-x-hidden">
            <BigCalendar autoFilterForDoctor={true} blockOnly={!canSelfManage} fixedDoctorId={canSelfManage ? doctorId : undefined} allowGuestCreation={canSelfManage} />
          </TabsContent>

          {reportedAgendas.map((agenda) => (
            <TabsContent
              key={agenda.doctorId}
              value={`agenda-${agenda.doctorId}`}
              className="mt-6 min-w-0 overflow-x-hidden"
            >
              <BigCalendar doctorId={agenda.doctorId} doctorName={agenda.name} readOnly />
            </TabsContent>
          ))}
        </Tabs>
      ) : isPureDoctor ? (
        <BigCalendar autoFilterForDoctor={true} blockOnly={!canSelfManage} fixedDoctorId={canSelfManage ? doctorId : undefined} allowGuestCreation={canSelfManage} />
      ) : (
        <Tabs defaultValue="calendar" className="min-w-0 flex-1 overflow-x-hidden">
          <TabsList className="inline-flex h-12 items-center justify-center rounded-xl bg-gray-100 p-1.5">
            <TabsTrigger
              value="calendar"
              className="inline-flex items-center justify-center gap-2 rounded-lg px-6 py-2.5 text-sm font-medium transition-all data-[state=active]:bg-white data-[state=active]:text-greenPrimary data-[state=active]:shadow-md"
            >
              <Calendar className="h-4 w-4" />
              Calendario
            </TabsTrigger>
            <TabsTrigger
              value="queue"
              className="inline-flex items-center justify-center gap-2 rounded-lg px-6 py-2.5 text-sm font-medium transition-all data-[state=active]:bg-white data-[state=active]:text-greenPrimary data-[state=active]:shadow-md"
            >
              <Users className="h-4 w-4" />
              Cola del Día
            </TabsTrigger>
          </TabsList>

          <TabsContent value="calendar" className="mt-6 min-w-0 overflow-x-hidden">
            <DoctorTabsContainer />
          </TabsContent>

          <TabsContent value="queue" className="mt-6 min-w-0 overflow-x-hidden">
            <QueuePanel />
          </TabsContent>
          </Tabs>
      )}

      <QuickBookAppointmentSheet
        open={isQuickBookOpen}
        onOpenChange={setIsQuickBookOpen}
        fixedDoctorId={isPureDoctor && canSelfManage ? doctorId : undefined}
        allowGuestCreation={!isPureDoctor || canSelfManage}
      />
    </div>
  );
};

export default ShiftsPage;
