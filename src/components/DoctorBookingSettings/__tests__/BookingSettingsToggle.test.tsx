import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { BookingSettingsToggle } from "../BookingSettingsToggle";
import type { DoctorBookingSettingsResponseDto } from "@/types/DoctorBookingSettings";

const state = vi.hoisted(() => ({
  settings: undefined as DoctorBookingSettingsResponseDto | undefined,
  mutateAsync: vi.fn(),
  toast: vi.fn(),
}));

vi.mock("@/hooks/DoctorBookingSettings/useDoctorBookingSettings", () => ({
  useDoctorBookingSettings: () => ({
    settings: state.settings,
    allowOnlineBooking: state.settings?.allowOnlineBooking ?? true,
    isLoading: false,
  }),
}));

vi.mock("@/hooks/DoctorBookingSettings/useDoctorBookingSettingsMutation", () => ({
  useDoctorBookingSettingsMutation: () => ({
    updateSettings: { mutateAsync: state.mutateAsync },
    isUpdating: false,
  }),
}));

vi.mock("@/hooks/use-toast", () => ({
  useToast: () => ({ toast: state.toast }),
}));

const settings = (
  bookingNotice: string | null,
): DoctorBookingSettingsResponseDto => ({
  id: 6,
  doctorId: 2025354,
  allowOnlineBooking: true,
  canSelfManageSchedule: true,
  bookingNotice,
  createdAt: "2026-02-20T16:12:15.000Z",
  updatedAt: "2026-02-20T16:12:15.000Z",
});

describe("BookingSettingsToggle — aviso al reservar", () => {
  beforeEach(() => {
    state.mutateAsync.mockReset().mockResolvedValue(undefined);
    state.toast.mockReset();
  });

  it("guarda el aviso recortado", async () => {
    state.settings = settings(null);
    render(<BookingSettingsToggle doctorId={2025354} />);

    const save = screen.getByRole("button", { name: "Guardar aviso" });
    expect(save).toBeDisabled();

    fireEvent.change(screen.getByLabelText("Aviso al paciente al reservar"), {
      target: { value: "  Atención solo particular (sin obra social).  " },
    });
    fireEvent.click(save);

    await waitFor(() =>
      expect(state.mutateAsync).toHaveBeenCalledWith({
        doctorId: 2025354,
        dto: { bookingNotice: "Atención solo particular (sin obra social)." },
      }),
    );
    expect(state.toast).toHaveBeenCalledWith(
      expect.objectContaining({ title: "Aviso guardado" }),
    );
  });

  it("muestra el aviso guardado y al vaciarlo lo quita con null", async () => {
    state.settings = settings("Atención solo particular");
    render(<BookingSettingsToggle doctorId={2025354} />);

    const field = screen.getByLabelText("Aviso al paciente al reservar");
    expect(field).toHaveValue("Atención solo particular");

    fireEvent.change(field, { target: { value: "   " } });
    fireEvent.click(screen.getByRole("button", { name: "Guardar aviso" }));

    await waitFor(() =>
      expect(state.mutateAsync).toHaveBeenCalledWith({
        doctorId: 2025354,
        dto: { bookingNotice: null },
      }),
    );
    expect(state.toast).toHaveBeenCalledWith(
      expect.objectContaining({ title: "Aviso quitado" }),
    );
  });
});
