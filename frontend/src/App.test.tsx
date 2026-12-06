import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import App from "./App";

describe("NetGuardian App", () => {
  beforeEach(() => {
    localStorage.clear();
    window.history.pushState({}, "", "/");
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
  });

  it("redirects unauthenticated users to login page", () => {
    render(<App />);
    expect(screen.getByText("Demo Student Login (Alex Rivera)")).toBeInTheDocument();
  });

  it("renders sidebar navigation and overview heading when authenticated", () => {
    localStorage.setItem("netguardian_auth_token", "test-jwt-token");
    localStorage.setItem(
      "netguardian_auth_user",
      JSON.stringify({
        id: 1,
        username: "alex.rivera",
        full_name: "Alex Rivera",
        email: "alex.rivera@netguardian.edu",
        role: "student",
      })
    );

    render(<App />);
    expect(screen.getByText("NetGuardian")).toBeInTheDocument();
    expect(screen.getByText("Learning Dashboard")).toBeInTheDocument();
    expect(screen.getByText("Network Simulation Lab")).toBeInTheDocument();
    expect(screen.getByText("NetGuardian Command Overview")).toBeInTheDocument();
  });
});
