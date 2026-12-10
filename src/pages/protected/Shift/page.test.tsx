import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mockReportedAgendas = vi.hoisted(() => vi.fn());

vi.mock("react-helmet-async", () => ({
  Helmet: () => null,
}));
vi.mock("@tanstack/react-query", () => ({
  useQueryClient: () => ({ invalidateQueries: vi.fn() }),
}));
vi.mock("@/hooks/useRoles", () => ({
  default: () => ({
    isDoctor: true,
    isAdmin: false,
    isSecretary: false,
    isLaboratory: false,
  }),
}));
vi.mock("@/hooks/DoctorBookingSettings", () => ({
  useCanSelfManageSchedule: () => ({ canSelfManage: false, doctorId: 176 }),
}));
vi.mock("@/hooks/Doctor/useMyReportedAgendas", () => ({
  useMyReportedAgendas: mockReportedAgendas,
}));
vi.mock("@/components/Appointments", () => ({
  BigCalendar: (props: {
    doctorId?: number;
    autoFilterForDoctor?: boolean;
    readOnly?: boolean;
  }) => (
    <div
      data-testid="calendar"
      data-doctor={props.doctorId ?? "me"}
      data-readonly={String(props.readOnly ?? false)}
    />
  ),
  CreateAppointmentDialog: () => null,
  CreateOverturnDialog: () => null,
}));
vi.mock("@/components/Appointments/QuickBook", () => ({
  QuickBookAppointmentSheet: () => null,
}));
vi.mock("@/components/Appointments/DoctorTabs", () => ({
  DoctorTabsContainer: () => null,
}));
vi.mock("@/components/Queue", () => ({ QueuePanel: () => null }));
vi.mock("@/components/PageHeader", () => ({
  PageHeader: ({ title }: { title: string }) => <h1>{title}</h1>,
}));
vi.mock("@/components/Appointments/Calendar/big-calendar.css", () => ({}));

import ShiftsPage from "./page";

describe("Mis Turnos del médico", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("sin agendas de equipo muestra solo su calendario, sin pestañas", () => {
    mockReportedAgendas.mockReturnValue({ reportedAgendas: [] });

    render(<ShiftsPage />);

    expect(screen.queryByRole("tab")).not.toBeInTheDocument();
    expect(screen.getByTestId("calendar")).toHaveAttribute("data-doctor", "me");
  });

  it("con una agenda que informa, la abre en su pestaña en solo lectura", async () => {
    mockReportedAgendas.mockReturnValue({
      reportedAgendas: [{ doctorId: 2028222, name: "INCOR DENSITOMETRIA" }],
    });

    render(<ShiftsPage />);

    expect(screen.getByRole("tab", { name: "Mi agenda" })).toBeInTheDocument();
    expect(screen.getByTestId("calendar")).toHaveAttribute("data-doctor", "me");

    await userEvent.click(
      screen.getByRole("tab", { name: "INCOR DENSITOMETRIA" }),
    );

    const calendar = screen.getByTestId("calendar");
    expect(calendar).toHaveAttribute("data-doctor", "2028222");
    expect(calendar).toHaveAttribute("data-readonly", "true");
  });
});
