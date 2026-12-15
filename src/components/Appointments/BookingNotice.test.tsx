import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { BookingNotice } from "./BookingNotice";

describe("BookingNotice", () => {
  it("muestra el aviso del profesional", () => {
    render(<BookingNotice notice="Atención solo particular (sin obra social)." />);
    expect(screen.getByTestId("booking-notice")).toHaveTextContent(
      "Atención solo particular (sin obra social).",
    );
  });

  it.each([null, undefined, "   "])("sin aviso (%s) no muestra nada", (notice) => {
    render(<BookingNotice notice={notice} />);
    expect(screen.queryByTestId("booking-notice")).toBeNull();
  });
});
