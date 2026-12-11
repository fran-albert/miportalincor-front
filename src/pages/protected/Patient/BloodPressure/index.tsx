import { Helmet } from "react-helmet-async";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, HeartPulse } from "lucide-react";

import { BloodPressureView } from "@/components/BloodPressure/BloodPressureView";
import { PageHeader } from "@/components/PageHeader";
import { PatientCardSkeleton } from "@/components/Skeleton/Patient";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { usePatient } from "@/hooks/Patient/usePatient";
import useUserRole from "@/hooks/useRoles";

const PatientBloodPressurePage = () => {
  const { slug = "" } = useParams();
  const id = slug.split("-").pop() ?? "";
  const { isDoctor, isAdmin } = useUserRole();

  const { patient, isLoading, error } = usePatient({ auth: true, id });

  const patientName = patient
    ? `${patient.firstName} ${patient.lastName}`
    : "Paciente";

  if (isLoading && !patient) {
    return (
      <div className="space-y-4 p-6">
        <div className="gap-6 md:grid md:grid-cols-[320px_1fr]">
          <PatientCardSkeleton />
        </div>
      </div>
    );
  }

  return (
    <>
      <Helmet>
        <title>{`${patientName} - Control de presión arterial`}</title>
      </Helmet>

      <div className="space-y-6 p-6">
        <PageHeader
          breadcrumbItems={[
            { label: "Inicio", href: "/inicio" },
            { label: "Pacientes", href: "/pacientes" },
            { label: patientName, href: `/pacientes/${slug}` },
            { label: "Control de presión arterial" },
          ]}
          title={`Control de presión arterial - ${patientName}`}
          description="Controles tomados en la clínica, con el promedio y la evolución del período"
          icon={<HeartPulse className="h-6 w-6" />}
          actions={
            <Link to={`/pacientes/${slug}`}>
              <Button variant="outline" className="shadow-sm">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Volver
              </Button>
            </Link>
          }
        />

        {error || !patient ? (
          <Card className="border-red-200 bg-red-50">
            <CardContent className="py-4">
              <p className="text-red-600">
                Hubo un error al cargar los datos del paciente.
              </p>
            </CardContent>
          </Card>
        ) : (
          <BloodPressureView
            patientUserId={patient.id}
            patientName={patientName}
            canDelete={isDoctor || isAdmin}
          />
        )}
      </div>
    </>
  );
};

export default PatientBloodPressurePage;
