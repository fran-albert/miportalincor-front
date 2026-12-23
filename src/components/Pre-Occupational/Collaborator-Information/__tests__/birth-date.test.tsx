import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import CollaboratorInformationCard from "..";
import { Collaborator } from "@/types/Collaborator/Collaborator";

const renderWithBirthDate = (birthDate: string) =>
  render(
    <MemoryRouter>
      <CollaboratorInformationCard
        collaborator={
          {
            id: 1,
            firstName: "Prueba",
            lastName: "Colaborador",
            userName: "90000099",
            birthDate,
          } as unknown as Collaborator
        }
      />
    </MemoryRouter>
  );

describe("fecha de nacimiento del colaborador", () => {
  it.each([
    ["06-05-1990", "06/05/1990"],
    ["17-06-1977", "17/06/1977"],
    ["1990-05-06", "06/05/1990"],
  ])("muestra %s como %s", (birthDate, expected) => {
    renderWithBirthDate(birthDate);
    expect(screen.getByText(expected)).toBeInTheDocument();
  });
});
