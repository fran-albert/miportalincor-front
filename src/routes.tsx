import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import SpecialityPage from "./pages/protected/Specialities/page";
import LoginPage from "./pages/auth/Login";
import SignupPage from "./pages/auth/Signup";
import HomePage from "./pages/protected/Home";
import DoctorsComponent from "./pages/protected/Doctors";
import PatientsComponent from "./pages/protected/Patients";
import { Private_Routes } from "./routes/Private-Routes";
import DoctorPage from "./pages/protected/Doctor";
import CreatePatientPage from "./pages/protected/Patient/Create";
import CreateDoctorPage from "./pages/protected/Doctor/Create";
import DoctorProfilePage from "./pages/protected/Doctor/Profile";
import PatientProfilePage from "./pages/protected/Patient/Profile";
import HealthInsurancesPage from "./pages/protected/Health-Insurance";
import MyProfilePage from "./pages/protected/Profile/page";
import MyStudiesPage from "./pages/protected/My-Studies";
import LaboratoriesPage from "./pages/protected/Laboratories";
import RequestEmailPassword from "./components/Request-Mail-Password";
import ResetPaswordPage from "./pages/auth/Reset-Password";
import BlodTestPage from "./pages/protected/Blod-Test";
import StudyTypePage from "./pages/protected/Study-Type";
import AccessDeniedPage from "./pages/protected/Access-Denied";
import PreOcuppationalPage from "./pages/protected/Collaborators";
import PreOccupationalPreviewPage from "./pages/protected/Collaborator/Pre-Occupattional/Preview";
import NutritionPage from "./pages/protected/Patient/Nutrition";
import CreateCollaboratorPage from "./pages/protected/Collaborator/Create";
import CreatePreoccupationalPage from "./pages/protected/Collaborator/Pre-Occupattional/Create";
import LaboralIncorPage from "./pages/protected/Laboral-Incor";
import LaborReportBrandingConfigPage from "./pages/protected/Laboral-Incor/Report-Branding-Config";
import ProgramsPage from "./pages/protected/Programs";
import ProgramDetailPage from "./pages/protected/Programs/Detail";
import EnrollmentDetailPage from "./pages/protected/Programs/Enrollment";
import MyProgramsPage from "./pages/protected/My-Programs";
import MyEnrollmentDetailPage from "./pages/protected/My-Programs/Detail";
import QrAttendancePage from "./pages/protected/Attendance/Qr";
import StudyInboxPage from "./pages/protected/StudyInbox";
import StudyReportsPage from "./pages/protected/Study-Reports";
import CompaniesPage from "./pages/protected/Companies";
import CompanyPage from "./pages/protected/Company";
import CollaboratorEditPage from "./pages/protected/Collaborator/Edit";
import CollaboratorPage from "./pages/protected/Collaborator";
import PatientDashboardPage from "./pages/protected/Patient";
import PatientHistoryPage from "./pages/protected/Patient/Historia-Clinica";
import PatientStudiesPage from "./pages/protected/Patient/Studies";
import PatientAntecedentesPage from "./pages/protected/Patient/Antecedentes";
import PatientEvolucionesPage from "./pages/protected/Patient/Evoluciones";
import PatientMedicacionActualPage from "./pages/protected/Patient/Medicacion-Actual";
import PatientAppointmentsPage from "./pages/protected/Patient/Appointments";
import PatientPeriodicCheckupsPage from "./pages/protected/Patient/PeriodicCheckups";
import DoctorHistoryPage from "./pages/protected/Doctor/Historia-Clinica";
import DoctorStudiesPage from "./pages/protected/Doctor/Studies";
import DoctorEvolucionesPage from "./pages/protected/Doctor/Evoluciones";
import DoctorAntecedentesPage from "./pages/protected/Doctor/Antecedentes";
import DoctorMedicacionActualPage from "./pages/protected/Doctor/Medicacion-Actual";
import ShiftsPage from "./pages/protected/Shift/page";
import MyAppointmentsPage from "./pages/protected/My-Appointments/page";
import DoctorHorariosPage from "./pages/protected/Doctor/Horarios";
import DoctorNotificacionesPage from "./pages/protected/Doctor/Notificaciones";
import DoctorWaitingRoomPage from "./pages/protected/Doctor-Waiting-Room";
import MySettingsPage from "./pages/protected/My-Settings";
import { DashboardLayout } from "./layouts/DashboardLayout";
import CollaboratorExamenesPage from "./pages/protected/Collaborator/Examenes";
import CollaboratorEvolucionesPage from "./pages/protected/Collaborator/Evoluciones";
import CollaboratorProfilePage from "./pages/protected/Collaborator/Profile";
import CollaboratorStudiesPage from "./pages/protected/Collaborator/Estudios";
import UsersComponent from "./pages/protected/Users";
import RoleManagementPage from "./pages/protected/Role-Management";
import AssignRolesPage from "./pages/protected/Assign-Roles";
import SecretariesComponent from "./pages/protected/Secretaries";
import CreateSecretaryPage from "./pages/protected/Secretary/Create";
import AuditPage from "./pages/protected/Audit";
import SettingsPage from "./pages/protected/Settings";
import MyPrescriptionRequestsPage from "./pages/protected/My-Prescription-Requests/page";
import MyCheckupsPage from "./pages/protected/My-Checkups/page";
import MyVaccinationPage from "./pages/protected/My-Vaccination/page";
import DoctorPrescriptionRequestsPage from "./pages/protected/Doctor-Prescription-Requests/page";
import PatientGreenCardPage from "./pages/protected/Patient/Green-Card";
import PatientVaccinationPage from "./pages/protected/Patient/Vaccination";
import PatientBloodPressurePage from "./pages/protected/Patient/BloodPressure";
import PatientPediatricGrowthPage from "./pages/protected/Patient/PediatricGrowth";
import DoctorServicesPage from "./pages/protected/Admin/Doctor-Services";
import HolidaysPage from "./pages/protected/Admin/Holidays";
import AppointmentsReportsPage from "./pages/protected/Admin/Appointments-Reports";
import ConversationsPage from "./pages/protected/Conversations";
import { Toaster as SonnerToaster } from "sonner";
import { environment } from "./config/environment";

const enableConversationsPreview =
  environment.NODE_ENV !== "production" && environment.CONVERSATIONS_MOCK;
const enableConversations = environment.CONVERSATIONS_ENABLED;

function App() {
  return (
    <Router>
      <Routes>
        {/* Rutas públicas (sin sidebar ni header) */}
        <Route path="/iniciar-sesion" element={<LoginPage />} />
        {/* Alta autogestionada: pública; con #t=<token> viene precargada
            desde la reserva de turno como invitado */}
        <Route path="/registrarse" element={<SignupPage />} />
        <Route path="/restablecer-contraseña" element={<RequestEmailPassword />} />
        <Route path="/nueva-contraseña" element={<ResetPaswordPage />} />
        <Route path="/reset-password" element={<ResetPaswordPage />} />
        <Route path="/acceso-denegado" element={<AccessDeniedPage />} />
        {/* Asistencia por QR: pública a propósito, el paciente se identifica
            con su DNI sin loguearse (los QR están pegados en los consultorios) */}
        <Route path="/asistencia/qr/:qrToken" element={<QrAttendancePage />} />
        {enableConversationsPreview && (
          <Route
            path="/conversaciones-preview"
            element={<ConversationsPage standalonePreview />}
          />
        )}

        {/* Rutas protegidas (con sidebar y header) */}
        <Route element={<DashboardLayout />}>
          <Route
            path="/"
            element={
              <Private_Routes>
                <HomePage />
              </Private_Routes>
            }
          />
          <Route
            path="/inicio"
            element={
              <Private_Routes>
                <HomePage />
              </Private_Routes>
            }
          />

          {/* Sala de Espera del Médico */}
          <Route
            path="/mi-sala-de-espera"
            element={
              <Private_Routes allowedRoles={["Medico"]}>
                <DoctorWaitingRoomPage />
              </Private_Routes>
            }
          />
          <Route
            path="/mis-estudios-por-informar"
            element={
              <Private_Routes allowedRoles={["Medico"]}>
                <StudyReportsPage />
              </Private_Routes>
            }
          />

          {/* Configuración del Médico */}
          <Route
            path="/mi-configuracion"
            element={
              <Private_Routes allowedRoles={["Medico"]}>
                <MySettingsPage />
              </Private_Routes>
            }
          />

          {/* Estudios recibidos por email */}
          <Route
            path="/estudios-recibidos"
            element={
              <Private_Routes allowedRoles={["Secretaria", "Administrador"]}>
                <StudyInboxPage />
              </Private_Routes>
            }
          />

          {/* Turnos */}
          <Route
            path="/turnos"
            element={
              <Private_Routes allowedRoles={["Medico", "Secretaria", "Administrador"]}>
                <ShiftsPage />
              </Private_Routes>
            }
          />

          {enableConversations && (
            <Route
              path="/conversaciones"
              element={
                <Private_Routes allowedRoles={["Administrador", "Secretaria"]}>
                  <ConversationsPage />
                </Private_Routes>
              }
            />
          )}

          {/* Usuarios del Sistema */}
          <Route
            path="/usuarios"
            element={
              <Private_Routes allowedRoles={["Administrador"]}>
                <UsersComponent />
              </Private_Routes>
            }
          />

          {/* Gestión de Roles */}
          <Route
            path="/gestion-roles"
            element={
              <Private_Routes allowedRoles={["Administrador"]}>
                <RoleManagementPage />
              </Private_Routes>
            }
          />

          {/* Asignar Roles */}
          <Route
            path="/asignar-roles"
            element={
              <Private_Routes allowedRoles={["Administrador"]}>
                <AssignRolesPage />
              </Private_Routes>
            }
          />

          {/* Secretarias */}
          <Route
            path="/secretarias"
            element={
              <Private_Routes allowedRoles={["Administrador"]}>
                <SecretariesComponent />
              </Private_Routes>
            }
          />
          <Route
            path="/secretarias/agregar"
            element={
              <Private_Routes allowedRoles={["Administrador"]}>
                <CreateSecretaryPage />
              </Private_Routes>
            }
          />

          {/* Auditoria */}
          <Route
            path="/auditoria"
            element={
              <Private_Routes allowedRoles={["Administrador"]}>
                <AuditPage />
              </Private_Routes>
            }
          />

          {/* Configuración */}
          <Route
            path="/configuracion"
            element={
              <Private_Routes allowedRoles={["Administrador", "Secretaria"]}>
                <SettingsPage />
              </Private_Routes>
            }
          />

          {/* Servicios Médicos */}
          <Route
            path="/admin/servicios-medicos"
            element={
              <Private_Routes allowedRoles={["Administrador"]}>
                <DoctorServicesPage />
              </Private_Routes>
            }
          />

          <Route
            path="/admin/reportes-turnos"
            element={
              <Private_Routes allowedRoles={["Administrador", "Secretaria"]}>
                <AppointmentsReportsPage />
              </Private_Routes>
            }
          />

          <Route path="/admin/reportes-recetas" element={<Navigate to="/inicio" replace />} />
          <Route path="/admin/centro-recetas" element={<Navigate to="/inicio" replace />} />

          {/* Feriados */}
          <Route
            path="/admin/feriados"
            element={
              <Private_Routes allowedRoles={["Administrador"]}>
                <HolidaysPage />
              </Private_Routes>
            }
          />

          {/* Especialidades */}
          <Route
            path="/especialidades"
            element={
              <Private_Routes allowedRoles={["Medico", "Secretaria", "Administrador"]}>
                <SpecialityPage />
              </Private_Routes>
            }
          />

          {/* Perfil */}
          <Route
            path="/mi-perfil"
            element={
              <Private_Routes>
                <MyProfilePage />
              </Private_Routes>
            }
          />
          <Route
            path="/mis-estudios"
            element={
              <Private_Routes>
                <MyStudiesPage />
              </Private_Routes>
            }
          />
          <Route
            path="/mis-turnos"
            element={
              <Private_Routes allowedRoles={["Paciente"]}>
                <MyAppointmentsPage />
              </Private_Routes>
            }
          />
          <Route
            path="/mis-solicitudes-recetas"
            element={
              <Private_Routes allowedRoles={["Paciente"]}>
                <MyPrescriptionRequestsPage />
              </Private_Routes>
            }
          />
          <Route
            path="/mi-medicacion"
            element={<Navigate to="/mis-solicitudes-recetas?tab=medicacion" replace />}
          />
          <Route
            path="/mis-chequeos"
            element={
              <Private_Routes allowedRoles={["Paciente"]}>
                <MyCheckupsPage />
              </Private_Routes>
            }
          />
          <Route
            path="/mis-vacunas"
            element={
              <Private_Routes allowedRoles={["Paciente"]}>
                <MyVaccinationPage />
              </Private_Routes>
            }
          />

          {/* Solicitudes de Recetas - Médico */}
          <Route
            path="/solicitudes-recetas"
            element={
              <Private_Routes allowedRoles={["Medico"]}>
                <DoctorPrescriptionRequestsPage />
              </Private_Routes>
            }
          />

          <Route path="/bandeja-recetas" element={<Navigate to="/inicio" replace />} />

          {/* Pacientes */}
          <Route
            path="/pacientes"
            element={
              <Private_Routes allowedRoles={["Medico", "Secretaria", "Administrador"]}>
                <PatientsComponent />
              </Private_Routes>
            }
          />
          <Route
            path="/pacientes/agregar"
            element={
              <Private_Routes allowedRoles={["Secretaria", "Administrador"]}>
                <CreatePatientPage />
              </Private_Routes>
            }
          />
          <Route
            path="/pacientes/:slug"
            element={
              <Private_Routes allowedRoles={["Medico", "Secretaria", "Administrador"]}>
                <PatientDashboardPage />
              </Private_Routes>
            }
          />
          <Route
            path="/pacientes/:slug/perfil"
            element={
              <Private_Routes allowedRoles={["Medico", "Secretaria", "Administrador"]}>
                <PatientProfilePage />
              </Private_Routes>
            }
          />
          <Route
            path="/pacientes/:slug/historia-clinica"
            element={
              <Private_Routes allowedRoles={["Medico"]}>
                <PatientHistoryPage />
              </Private_Routes>
            }
          />
          <Route
            path="/pacientes/:slug/estudios"
            element={
              <Private_Routes allowedRoles={["Medico", "Secretaria", "Administrador"]}>
                <PatientStudiesPage />
              </Private_Routes>
            }
          />
          <Route
            path="/pacientes/:slug/historia-clinica/antecedentes"
            element={
              <Private_Routes allowedRoles={["Medico"]}>
                <PatientAntecedentesPage />
              </Private_Routes>
            }
          />
          <Route
            path="/pacientes/:slug/historia-clinica/evoluciones"
            element={
              <Private_Routes allowedRoles={["Medico"]}>
                <PatientEvolucionesPage />
              </Private_Routes>
            }
          />
          <Route
            path="/pacientes/:slug/historia-clinica/medicacion-actual"
            element={
              <Private_Routes allowedRoles={["Medico"]}>
                <PatientMedicacionActualPage />
              </Private_Routes>
            }
          />
          <Route
            path="/pacientes/:slug/laboratorios"
            element={
              <Private_Routes allowedRoles={["Medico"]}>
                <LaboratoriesPage role="paciente" />
              </Private_Routes>
            }
          />
          <Route
            path="/pacientes/:slug/control-nutricional"
            element={
              <Private_Routes allowedRoles={["Medico", "Secretaria"]}>
                <NutritionPage />
              </Private_Routes>
            }
          />
          <Route
            path="/pacientes/:slug/turnos"
            element={
              <Private_Routes allowedRoles={["Medico", "Secretaria", "Administrador"]}>
                <PatientAppointmentsPage />
              </Private_Routes>
            }
          />
          <Route
            path="/pacientes/:slug/chequeos-periodicos"
            element={
              <Private_Routes allowedRoles={["Medico", "Secretaria", "Administrador"]}>
                <PatientPeriodicCheckupsPage />
              </Private_Routes>
            }
          />
          <Route
            path="/pacientes/:slug/carton-verde"
            element={
              <Private_Routes allowedRoles={["Medico"]}>
                <PatientGreenCardPage />
              </Private_Routes>
            }
          />
          <Route
            path="/pacientes/:slug/vacunacion"
            element={
              <Private_Routes allowedRoles={["Medico"]}>
                <PatientVaccinationPage />
              </Private_Routes>
            }
          />
          <Route
            path="/pacientes/:slug/control-presion"
            element={
              <Private_Routes allowedRoles={["Medico", "Secretaria", "Administrador"]}>
                <PatientBloodPressurePage />
              </Private_Routes>
            }
          />
          <Route
            path="/pacientes/:slug/pediatria"
            element={
              <Private_Routes allowedRoles={["Medico", "Secretaria", "Administrador"]}>
                <PatientPediatricGrowthPage />
              </Private_Routes>
            }
          />

          {/* Médicos */}
          <Route
            path="/medicos"
            element={
              <Private_Routes allowedRoles={["Medico", "Secretaria", "Administrador"]}>
                <DoctorsComponent />
              </Private_Routes>
            }
          />
          <Route
            path="/medicos/agregar"
            element={
              <Private_Routes allowedRoles={["Secretaria", "Administrador"]}>
                <CreateDoctorPage />
              </Private_Routes>
            }
          />
          <Route
            path="/medicos/:slug"
            element={
              <Private_Routes allowedRoles={["Medico", "Secretaria", "Administrador"]}>
                <DoctorPage />
              </Private_Routes>
            }
          />
          <Route
            path="/medicos/:slug/perfil"
            element={
              <Private_Routes allowedRoles={["Medico", "Secretaria", "Administrador"]}>
                <DoctorProfilePage />
              </Private_Routes>
            }
          />
          <Route
            path="/medicos/:slug/historia-clinica"
            element={
              <Private_Routes allowedRoles={["Medico"]}>
                <DoctorHistoryPage />
              </Private_Routes>
            }
          />
          <Route
            path="/medicos/:slug/estudios"
            element={
              <Private_Routes allowedRoles={["Medico", "Secretaria", "Administrador"]}>
                <DoctorStudiesPage />
              </Private_Routes>
            }
          />
          <Route
            path="/medicos/:slug/historia-clinica/evoluciones"
            element={
              <Private_Routes allowedRoles={["Medico"]}>
                <DoctorEvolucionesPage />
              </Private_Routes>
            }
          />
          <Route
            path="/medicos/:slug/historia-clinica/medicacion-actual"
            element={
              <Private_Routes allowedRoles={["Medico"]}>
                <DoctorMedicacionActualPage />
              </Private_Routes>
            }
          />
          <Route
            path="/medicos/:slug/historia-clinica/antecedentes"
            element={
              <Private_Routes allowedRoles={["Medico"]}>
                <DoctorAntecedentesPage />
              </Private_Routes>
            }
          />
          <Route
            path="/medicos/:slug/laboratorios"
            element={
              <Private_Routes allowedRoles={["Medico"]}>
                <LaboratoriesPage role="medico" />
              </Private_Routes>
            }
          />
          <Route
            path="/medicos/:slug/control-nutricional"
            element={
              <Private_Routes allowedRoles={["Medico", "Secretaria"]}>
                <NutritionPage />
              </Private_Routes>
            }
          />
          <Route
            path="/medicos/:slug/horarios"
            element={
              <Private_Routes allowedRoles={["Secretaria", "Administrador"]}>
                <DoctorHorariosPage />
              </Private_Routes>
            }
          />
          <Route
            path="/medicos/:slug/notificaciones"
            element={
              <Private_Routes allowedRoles={["Secretaria", "Administrador"]}>
                <DoctorNotificacionesPage />
              </Private_Routes>
            }
          />

          {/* Incor Laboral */}
          <Route
            path="/incor-laboral"
            element={
              <Private_Routes allowedRoles={["Medico", "Secretaria", "Administrador"]}>
                <LaboralIncorPage />
              </Private_Routes>
            }
          />
          <Route
            path="/incor-laboral/configuracion/informes"
            element={
              <Private_Routes allowedRoles={["Medico", "Secretaria", "Administrador"]}>
                <LaborReportBrandingConfigPage />
              </Private_Routes>
            }
          />
          <Route
            path="/incor-laboral/empresas"
            element={
              <Private_Routes allowedRoles={["Medico", "Secretaria"]}>
                <CompaniesPage />
              </Private_Routes>
            }
          />
          <Route
            path="/incor-laboral/empresas/:id"
            element={
              <Private_Routes allowedRoles={["Medico", "Secretaria"]}>
                <CompanyPage />
              </Private_Routes>
            }
          />
          <Route
            path="/incor-laboral/colaboradores"
            element={
              <Private_Routes allowedRoles={["Medico", "Secretaria"]}>
                <PreOcuppationalPage />
              </Private_Routes>
            }
          />
          <Route
            path="/incor-laboral/colaboradores/agregar"
            element={
              <Private_Routes allowedRoles={["Secretaria", "Administrador", "Medico"]}>
                <CreateCollaboratorPage />
              </Private_Routes>
            }
          />
          <Route
            path="/incor-laboral/colaboradores/:slug"
            element={
              <Private_Routes allowedRoles={["Medico", "Secretaria"]}>
                <CollaboratorPage />
              </Private_Routes>
            }
          />
          <Route
            path="/incor-laboral/colaboradores/:slug/editar"
            element={
              <Private_Routes allowedRoles={["Medico", "Secretaria"]}>
                <CollaboratorEditPage />
              </Private_Routes>
            }
          />
          <Route
            path="/incor-laboral/colaboradores/:slug/perfil"
            element={
              <Private_Routes allowedRoles={["Medico", "Secretaria"]}>
                <CollaboratorProfilePage />
              </Private_Routes>
            }
          />
          <Route
            path="/incor-laboral/colaboradores/:slug/examenes"
            element={
              <Private_Routes allowedRoles={["Medico", "Secretaria"]}>
                <CollaboratorExamenesPage />
              </Private_Routes>
            }
          />
          <Route
            path="/incor-laboral/colaboradores/:slug/evoluciones"
            element={
              <Private_Routes allowedRoles={["Medico", "Secretaria"]}>
                <CollaboratorEvolucionesPage />
              </Private_Routes>
            }
          />
          <Route
            path="/incor-laboral/colaboradores/:slug/estudios"
            element={
              <Private_Routes allowedRoles={["Medico", "Secretaria"]}>
                <CollaboratorStudiesPage />
              </Private_Routes>
            }
          />
          <Route
            path="/incor-laboral/colaboradores/:slug/examen/:medicalEvaluationId"
            element={
              <Private_Routes allowedRoles={["Medico", "Secretaria"]}>
                <CreatePreoccupationalPage />
              </Private_Routes>
            }
          />
          <Route
            path="/incor-laboral/colaboradores/:slug/examen/:medicalEvaluationId/previsualizar-informe"
            element={
              <Private_Routes allowedRoles={["Medico", "Secretaria"]}>
                <PreOccupationalPreviewPage />
              </Private_Routes>
            }
          />

          <Route
            path="/programas"
            element={
              <Private_Routes
                allowedRoles={[
                  "Administrador",
                  "Medico",
                  "Profesor",
                  "Secretaria",
                ]}
              >
                <ProgramsPage />
              </Private_Routes>
            }
          />
          <Route
            path="/programas/:programId"
            element={
              <Private_Routes
                allowedRoles={[
                  "Administrador",
                  "Medico",
                  "Profesor",
                  "Secretaria",
                ]}
              >
                <ProgramDetailPage />
              </Private_Routes>
            }
          />
          <Route
            path="/programas/:programId/inscripciones/:enrollmentId"
            element={
              <Private_Routes
                allowedRoles={[
                  "Administrador",
                  "Medico",
                  "Profesor",
                  "Secretaria",
                ]}
              >
                <EnrollmentDetailPage />
              </Private_Routes>
            }
          />
          <Route
            path="/mis-programas"
            element={
              <Private_Routes allowedRoles={["Paciente"]}>
                <MyProgramsPage />
              </Private_Routes>
            }
          />
          <Route
            path="/mis-programas/:enrollmentId"
            element={
              <Private_Routes allowedRoles={["Paciente"]}>
                <MyEnrollmentDetailPage />
              </Private_Routes>
            }
          />
          {/* Obras Sociales */}
          <Route
            path="/obras-sociales"
            element={
              <Private_Routes allowedRoles={["Medico", "Secretaria", "Administrador"]}>
                <HealthInsurancesPage />
              </Private_Routes>
            }
          />

          {/* Análisis Bioquímicos */}
          <Route
            path="/analisis-bioquimicos"
            element={
              <Private_Routes allowedRoles={["Medico", "Secretaria", "Administrador"]}>
                <BlodTestPage />
              </Private_Routes>
            }
          />

          {/* Tipos de Estudios */}
          <Route
            path="/tipos-de-estudios"
            element={
              <Private_Routes allowedRoles={["Medico", "Secretaria", "Administrador"]}>
                <StudyTypePage />
              </Private_Routes>
            }
          />
        </Route>
      </Routes>
      <SonnerToaster
        position="top-right"
        richColors
        closeButton
        expand
        duration={6000}
      />
    </Router>
  );
}

export default App;
