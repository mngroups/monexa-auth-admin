import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { LoginShowcasePreview } from "../login-showcase-preview";

const base = {
  headline: "",
  body: "",
  colorFrom: "",
  colorTo: "",
  logoUrl: null,
  previewUrl: null,
};

describe("LoginShowcasePreview", () => {
  it("renders the chosen text, gradient, logo and preview frame", () => {
    render(
      <LoginShowcasePreview
        values={{
          headline: "Halo",
          body: "Dunia",
          colorFrom: "#112233",
          colorTo: "#445566",
          logoUrl: "https://a/logo",
          previewUrl: "https://a/preview",
        }}
      />
    );
    expect(screen.getByTestId("showcase-headline")).toHaveTextContent("Halo");
    expect(screen.getByTestId("showcase-body")).toHaveTextContent("Dunia");
    expect(screen.getByTestId("login-showcase-preview").style.background).toContain(
      "linear-gradient"
    );
    expect(screen.getByTestId("showcase-preview-frame")).toBeInTheDocument();
    expect(document.querySelectorAll("img")).toHaveLength(2);
  });

  it("falls back to the generic Monexa look", () => {
    render(<LoginShowcasePreview values={base} />);
    expect(screen.getByText("Monexa")).toBeInTheDocument();
    expect(screen.getByTestId("showcase-headline")).toHaveTextContent(
      "Satu akun untuk semua aplikasi Monexa"
    );
    expect(screen.queryByTestId("showcase-preview-frame")).toBeNull();
  });
});
