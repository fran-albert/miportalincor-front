// @vitest-environment jsdom
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { BloodPressureView } from "./BloodPressureView";
import type { BloodPressureList } from "@/types/BloodPressure/BloodPressure";

const mocks = vi.hoisted(() => ({
  useBloodPressureControls: vi.fn(),
  createControl: { mutateAsync: vi.fn(), isPending: false },
  updateControl: { mutateAsync: vi.fn(), isPending: false },
  deleteControl: { mutateAsync: vi.fn(), isPending: false },
  showSuccess: vi.fn(),
  showError: vi.fn(),
}));

vi.mock("@/hooks/BloodPressure/useBloodPressure", () => ({
  useBloodPressureControls: mocks.useBloodPressureControls,
  useBloodPressureMutations: () => ({
    createControl: mocks.createControl,
    updateControl: mocks.updateControl,
    deleteControl: mocks.deleteControl,
  }),
}));

vi.mock("@/hooks/Toast/toast-context", () => ({
  useToastContext: () => ({
    showSuccess: mocks.showSuccess,
    showError: mocks.showError,
  }),
}));

vi.mock("./BloodPressureChart", () => ({
  BloodPressureChart: () => <div data-testid="chart" />,
}));

const list: BloodPressureList = {
  items: [
    {
      id: "c2",
      patientUserId: "p1",
      date: "2026-12-10",
      time: "10:15",
      systolic: 130,
      diastolic: 78,
      createdByName: "Ayelen Straccia",
    },
    {
      id: "c1",
      patientUserId: "p1",
      date: "2026-12-03",
      time: "10:00",
      systolic: 145,
      diastolic: 90,
      createdByName: "Ayelen Straccia",
    },
  ],
  summary: { count: 2, avgSystolic: 138, avgDiastolic: 84 },
};

const renderView = (canDelete = true) =>
  render(
    <BloodPressureView patientUserId="p1" patientName="Ana Pérez" canDelete={canDelete} />
  );

describe("BloodPressureView", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.useBloodPressureControls.mockReturnValue({
      data: list,
      isLoading: false,
      isError: false,
    });
    mocks.createControl.mutateAsync.mockResolvedValue({});
    mocks.updateControl.mutateAsync.mockResolvedValue({});
    mocks.deleteControl.mutateAsync.mockResolvedValue(undefined);
  });

  it("muestra la tabla, el promedio y el total del período", () => {
    renderView();

    expect(screen.getByText("138/84 mmHg")).toBeTruthy();
    expect(screen.getByText("Total de controles").nextElementSibling?.textContent).toBe("2");
    const rows = screen.getAllByRole("row");
    expect(within(rows[1]).getByText("10/12/2026")).toBeTruthy();
    expect(within(rows[1]).getByText("Ayelen Straccia")).toBeTruthy();
    expect(screen.getByTestId("chart")).toBeTruthy();
  });

  it("carga un control con los cuatro datos", async () => {
    const user = userEvent.setup();
    renderView();

    await user.type(screen.getByLabelText("Sistólica (mmHg)"), "128");
    await user.type(screen.getByLabelText("Diastólica (mmHg)"), "76");
    await user.click(screen.getByRole("button", { name: "Guardar control" }));

    expect(mocks.createControl.mutateAsync).toHaveBeenCalledWith(
      expect.objectContaining({ systolic: 128, diastolic: 76 })
    );
    expect(mocks.showSuccess).toHaveBeenCalledWith("Control guardado", "128/76 mmHg");
  });

  it("no guarda si la sistólica no supera a la diastólica y dice por qué", async () => {
    const user = userEvent.setup();
    renderView();

    await user.type(screen.getByLabelText("Sistólica (mmHg)"), "80");
    await user.type(screen.getByLabelText("Diastólica (mmHg)"), "120");
    await user.click(screen.getByRole("button", { name: "Guardar control" }));

    expect(mocks.createControl.mutateAsync).not.toHaveBeenCalled();
    expect(screen.getByRole("alert").textContent).toBe(
      "La sistólica tiene que ser mayor que la diastólica."
    );
  });

  it("muestra el motivo cuando la API rechaza el control", async () => {
    mocks.createControl.mutateAsync.mockRejectedValue({
      response: { data: { message: "La fecha no puede ser futura" } },
    });
    const user = userEvent.setup();
    renderView();

    await user.type(screen.getByLabelText("Sistólica (mmHg)"), "128");
    await user.type(screen.getByLabelText("Diastólica (mmHg)"), "76");
    await user.click(screen.getByRole("button", { name: "Guardar control" }));

    expect((await screen.findByRole("alert")).textContent).toBe(
      "La fecha no puede ser futura"
    );
  });

  it("corrige un control existente", async () => {
    const user = userEvent.setup();
    renderView();

    await user.click(
      screen.getByRole("button", { name: "Corregir el control del 03/12/2026 10:00" })
    );
    const systolic = screen.getByLabelText("Sistólica (mmHg)") as HTMLInputElement;
    expect(systolic.value).toBe("145");
    await user.clear(systolic);
    await user.type(systolic, "142");
    await user.click(screen.getByRole("button", { name: "Guardar cambios" }));

    expect(mocks.updateControl.mutateAsync).toHaveBeenCalledWith({
      id: "c1",
      reading: { date: "2026-12-03", time: "10:00", systolic: 142, diastolic: 90 },
    });
  });

  it("elimina un control después de confirmar", async () => {
    const user = userEvent.setup();
    renderView();

    await user.click(
      screen.getByRole("button", { name: "Eliminar el control del 10/12/2026 10:15" })
    );
    await user.click(screen.getByRole("button", { name: "Eliminar control" }));

    expect(mocks.deleteControl.mutateAsync).toHaveBeenCalledWith("c2");
  });

  it("secretaría no ve el botón de eliminar", () => {
    renderView(false);

    expect(screen.queryByRole("button", { name: /Eliminar el control/ })).toBeNull();
    expect(screen.getAllByRole("button", { name: /Corregir el control/ })).toHaveLength(2);
  });

  it("sin controles lo dice y no deja descargar el PDF", () => {
    mocks.useBloodPressureControls.mockReturnValue({
      data: { items: [], summary: { count: 0, avgSystolic: null, avgDiastolic: null } },
      isLoading: false,
      isError: false,
    });
    renderView();

    expect(screen.getByText("No hay controles cargados en este período.")).toBeTruthy();
    expect(
      (screen.getByRole("button", { name: "Descargar PDF" }) as HTMLButtonElement).disabled
    ).toBe(true);
  });
});
