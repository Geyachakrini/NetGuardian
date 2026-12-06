import { beforeEach, describe, expect, it } from "vitest";
import { readNetGuardianSettings, writeNetGuardianSettings } from "./settingsStore";

describe("settingsStore", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("returns defaults when empty and persists updated settings", () => {
    expect(readNetGuardianSettings()).toEqual({
      horizonSeconds: 15,
      cooldownSeconds: 12,
      budgetKb: 3000,
    });

    writeNetGuardianSettings({
      horizonSeconds: 20,
      cooldownSeconds: 24,
      budgetKb: 5000,
    });

    expect(readNetGuardianSettings()).toEqual({
      horizonSeconds: 20,
      cooldownSeconds: 24,
      budgetKb: 5000,
    });
  });
});
