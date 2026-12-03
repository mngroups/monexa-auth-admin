import { render } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { ThemeInitScript } from "../theme-init-script";

const CODE = "document.documentElement.dataset.t='1'";

describe("ThemeInitScript", () => {
  it("is an inline script in the server HTML", () => {
    expect(renderToString(<ThemeInitScript code={CODE} />)).toBe(`<script>${CODE}</script>`);
  });

  it("renders nothing in a client render (no 'Encountered a script tag' warning)", () => {
    const { container } = render(<ThemeInitScript code={CODE} />);
    expect(container.querySelector("script")).toBeNull();
  });
});
