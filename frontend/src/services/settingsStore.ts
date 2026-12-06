export interface NetGuardianSettings {
  horizonSeconds: number;
  cooldownSeconds: number;
  budgetKb: number;
}

const SETTINGS_KEY = "netguardian_settings";

const DEFAULT_SETTINGS: NetGuardianSettings = {
  horizonSeconds: 15,
  cooldownSeconds: 12,
  budgetKb: 3000,
};

export function readNetGuardianSettings(): NetGuardianSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<NetGuardianSettings>;
    return {
      horizonSeconds:
        typeof parsed.horizonSeconds === "number" ? parsed.horizonSeconds : DEFAULT_SETTINGS.horizonSeconds,
      cooldownSeconds:
        typeof parsed.cooldownSeconds === "number" ? parsed.cooldownSeconds : DEFAULT_SETTINGS.cooldownSeconds,
      budgetKb:
        typeof parsed.budgetKb === "number" ? parsed.budgetKb : DEFAULT_SETTINGS.budgetKb,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function writeNetGuardianSettings(next: NetGuardianSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
}
