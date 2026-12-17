import { Helmet } from "react-helmet-async";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Baby } from "lucide-react";

import { PediatricGrowthView } from "@/components/PediatricGrowth/PediatricGrowthView";
import { PageHeader } from "@/components/PageHeader";
import { PatientCardSkeleton } from "@/components/Skeleton/Patient";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { usePatient } from "@/hooks/Patient/usePatient";
import useUserRole from "@/hooks/useRoles";

const PatientPediatricGrowthPage = () => {
  const { slug = "" } = useParams();
  const id = slug.split("-").pop() ?? "";
  const { isDoctor, isSecretary, isAdmin, session } = useUserRole();

  const { patient, isLoading, error } = usePatient({ auth: true, id });

  const patientName = patient ? `${patient.firstName} ${patient.lastName}` : "Paciente";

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
        <title>{`${patientName} - Pediatría`}</title>
      </Helmet>

      <div className="space-y-6 p-4 sm:p-6">
        <PageHeader
          breadcrumbItems={[
            { label: "Inicio", href: "/inicio" },
            { label: "Pacientes", href: "/pacientes" },
            { label: patientName, href: `/pacientes/${slug}` },
            { label: "Pediatría" },
          ]}
          title="Pediatría — Crecimiento"
          description="Peso, talla y perímetro cefálico con su percentil"
          icon={<Baby className="h-6 w-6" />}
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
              <p className="text-red-600">Hubo un error al cargar los datos del paciente.</p>
            </CardContent>
          </Card>
        ) : (
          <PediatricGrowthView
            patientUserId={patient.id}
            patientName={patientName}
            patientSlug={slug}
            fallbackBirthDate={patient.birthDate}
            fallbackGender={patient.gender}
            sessionUserId={session?.id}
            sessionName={
              session?.firstName ? `${session.firstName} ${session.lastName ?? ""}`.trim() : null
            }
            isDoctor={isDoctor}
            isSecretary={isSecretary}
            isAdmin={isAdmin}
          />
        )}
      </div>
    </>
  );
};

export default PatientPediatricGrowthPage;
