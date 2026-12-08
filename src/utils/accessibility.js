export const DEFAULT_ACCESSIBILITY = {
  highContrast: false,
  reducedMotion: false,
  textSize: "medium",
};

export function applyAccessibilitySettings(settings = {}) {
  const root = document.documentElement;

  root.dataset.highContrast = String(
    settings.highContrast ?? false
  );

  root.dataset.reducedMotion = String(
    settings.reducedMotion ?? false
  );

  root.dataset.textSize =
    settings.textSize || "medium";
}