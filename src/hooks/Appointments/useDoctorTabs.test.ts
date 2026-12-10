// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { MAX_OPEN_DOCTOR_TABS, useDoctorTabs } from "./useDoctorTabs";

const tab = (n: number) => ({ doctorId: n, doctorName: `Dr. Prueba ${n}` });

describe("useDoctorTabs", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("al abrir una agenda de más se cierra la que se abrió primero", () => {
    const { result } = renderHook(() => useDoctorTabs());

    for (let n = 1; n <= MAX_OPEN_DOCTOR_TABS + 1; n += 1) {
      act(() => result.current.addTab(tab(n)));
    }

    expect(result.current.tabs).toHaveLength(MAX_OPEN_DOCTOR_TABS);
    expect(result.current.tabs.map((t) => t.doctorId)).not.toContain(1);
    expect(result.current.activeTab).toBe(`doctor-${MAX_OPEN_DOCTOR_TABS + 1}`);
  });

  it("elegir una agenda ya abierta la activa sin duplicarla", () => {
    const { result } = renderHook(() => useDoctorTabs());
    act(() => result.current.addTab(tab(1)));
    act(() => result.current.addTab(tab(2)));

    act(() => result.current.addTab(tab(1)));

    expect(result.current.tabs).toHaveLength(2);
    expect(result.current.activeTab).toBe("doctor-1");
  });

  it("si había más agendas guardadas, quedan solo las últimas", () => {
    localStorage.setItem(
      "shift-doctor-tabs",
      JSON.stringify(Array.from({ length: 17 }, (_, i) => tab(i + 1))),
    );

    const { result } = renderHook(() => useDoctorTabs());

    expect(result.current.tabs.map((t) => t.doctorId)).toEqual([13, 14, 15, 16, 17]);
  });
});
