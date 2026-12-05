import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import App from "./App";

describe("NetGuardian Phase 1 App", () => {
  it("renders sidebar navigation and overview heading", () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() =>
        Promise.resolve(
          new Response(JSON.stringify([]), {
            status: 200,
            headers: { "Content-Type": "application/json" },
          })
        )
      )
    );

    render(<App />);
    expect(screen.getByText("NetGuardian")).toBeInTheDocument();
    expect(screen.getByText("Learning Dashboard")).toBeInTheDocument();
    expect(screen.getByText("Network Simulation Lab")).toBeInTheDocument();
    expect(screen.getByText("NetGuardian Command Overview")).toBeInTheDocument();
  });
});
