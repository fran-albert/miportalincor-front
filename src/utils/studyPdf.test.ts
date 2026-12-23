import { beforeEach, describe, expect, it, vi } from "vitest";
import { getStudyPdf } from "@/api/Study/get-study-pdf.action";
import { TOAST_EVENT } from "@/hooks/Toast/toast-context";
import { downloadStudyFile, viewStudyFile } from "./studyPdf";

vi.mock("@/api/Study/get-study-pdf.action", () => ({ getStudyPdf: vi.fn() }));

const mockGetPdf = vi.mocked(getStudyPdf);
const fileUrl = "https://s3/informe.pdf";
const withImages = {
  id: 7,
  fileUrl,
  ultrasoundImages: [{ id: 1, locationS3: "1.jpg", signedUrl: "https://s3/1.jpg" }],
};

describe("studyPdf", () => {
  const tab = {
    document: { title: "", body: { textContent: "" } },
    location: { href: "" },
  };
  const open = vi.fn();
  const onToast = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    tab.location.href = "";
    open.mockReturnValue(tab);
    vi.stubGlobal("open", open);
    URL.createObjectURL = vi.fn(() => "blob:armado");
    mockGetPdf.mockResolvedValue(new Blob(["%PDF"]));
    window.addEventListener(TOAST_EVENT, onToast);
    return () => window.removeEventListener(TOAST_EVENT, onToast);
  });

  it("sin imágenes aparte abre el archivo guardado", async () => {
    await viewStudyFile({ id: 7, fileUrl, ultrasoundImages: [] });
    expect(open).toHaveBeenCalledWith(fileUrl, "_blank");
    expect(mockGetPdf).not.toHaveBeenCalled();
  });

  it("con imágenes abre la pestaña en el click y muestra el PDF armado", async () => {
    const pending = viewStudyFile(withImages);
    expect(open).toHaveBeenCalledWith("", "_blank");
    await pending;
    expect(mockGetPdf).toHaveBeenCalledWith(7);
    expect(tab.location.href).toBe("blob:armado");
    expect(onToast).not.toHaveBeenCalled();
  });

  it("si no se puede armar abre el informe solo y avisa", async () => {
    mockGetPdf.mockRejectedValue(new Error("500"));
    await viewStudyFile(withImages);
    expect(tab.location.href).toBe(fileUrl);
    expect(onToast).toHaveBeenCalledTimes(1);
  });

  it("descarga con un nombre de archivo válido", async () => {
    let name = "";
    const click = vi
      .spyOn(HTMLAnchorElement.prototype, "click")
      .mockImplementation(function (this: HTMLAnchorElement) {
        name = this.download;
      });
    await downloadStudyFile(withImages, "ECOGRAFÍA DE ABDOMEN 23/12/2026");
    expect(click).toHaveBeenCalledTimes(1);
    expect(name).toBe("ECOGRAFÍA DE ABDOMEN 23-12-2026.pdf");
    click.mockRestore();
  });
});
