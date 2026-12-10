// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  getStudyPacsImages,
  getStudyPacsImagePreview,
} from "@/api/Study/Pacs-Images/study-pacs-images.actions";
import { StudyImagesGallery } from "./StudyImagesGallery";

vi.mock("@/api/Study/Pacs-Images/study-pacs-images.actions", () => ({
  getStudyPacsImages: vi.fn(),
  getStudyPacsImagePreview: vi.fn(),
}));

describe("StudyImagesGallery", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    let urlNumber = 0;
    vi.stubGlobal("URL", {
      createObjectURL: vi.fn(() => `blob:image-${++urlNumber}`),
      revokeObjectURL: vi.fn(),
    });
    vi.mocked(getStudyPacsImagePreview).mockResolvedValue(
      new Blob(["jpg"], { type: "image/jpeg" }),
    );
  });

  it("una sola imagen se muestra entera, sin recortarla en cuadrado", async () => {
    vi.mocked(getStudyPacsImages).mockResolvedValue(["instance-1"]);

    render(<StudyImagesGallery studyId={1} />);

    const image = await screen.findByAltText("Imagen 1 del estudio");
    expect(image.className).not.toContain("object-cover");
    expect(screen.getByText("1 imagen")).toBeInTheDocument();
  });

  it("varias imágenes siguen en grilla de miniaturas cuadradas", async () => {
    vi.mocked(getStudyPacsImages).mockResolvedValue(["instance-1", "instance-2"]);

    render(<StudyImagesGallery studyId={1} />);

    const image = await screen.findByAltText("Imagen 1 del estudio");
    expect(image.className).toContain("object-cover");
    expect(screen.getByText("2 imágenes")).toBeInTheDocument();
  });

  it("la vista ampliada pasa a tamaño real y vuelve a ajustarse", async () => {
    vi.mocked(getStudyPacsImages).mockResolvedValue(["instance-1", "instance-2"]);
    const user = userEvent.setup();

    render(<StudyImagesGallery studyId={1} />);
    await user.click(await screen.findByRole("button", { name: "Ver imagen 1" }));

    const enlarged = screen.getByAltText("Imagen 1 ampliada");
    expect(enlarged.className).toContain("object-contain");

    await user.click(screen.getByRole("button", { name: "Ver a tamaño real" }));
    expect(enlarged.className).toContain("max-w-none");

    await user.click(screen.getByRole("button", { name: "Ajustar a la pantalla" }));
    expect(enlarged.className).toContain("object-contain");
  });

  it("una hoja vertical abre directamente a tamaño real", async () => {
    vi.mocked(getStudyPacsImages).mockResolvedValue(["instance-1"]);
    const user = userEvent.setup();

    render(<StudyImagesGallery studyId={1} />);
    await user.click(await screen.findByRole("button", { name: "Ver imagen 1" }));

    const enlarged = screen.getByAltText("Imagen 1 ampliada");
    Object.defineProperty(enlarged, "naturalWidth", { value: 1200 });
    Object.defineProperty(enlarged, "naturalHeight", { value: 1420 });
    fireEvent.load(enlarged);

    expect(enlarged.className).toContain("max-w-none");
    expect(screen.getByRole("button", { name: "Ajustar a la pantalla" })).toBeInTheDocument();
  });
});
