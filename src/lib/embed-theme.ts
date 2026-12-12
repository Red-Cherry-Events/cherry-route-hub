import type { CSSProperties } from "react";

/** PE PLETT colours for the website chat and its sign-in screens (scoped to one root element). */
export const PEP_THEME_VARS = {
  "--cherry": "#065C5F",
  "--cherry-deep": "#043E40",
  "--cherry-foreground": "#ffffff",
  "--primary": "#065C5F",
  "--primary-foreground": "#ffffff",
  "--ring": "#065C5F",
  "--brand-green": "#73C26D",
  "--brand-blue": "#065C5F",
  "--brand-orange": "#043E40",
} as CSSProperties;

export const GRAVDURO_THEME_VARS = {
  "--cherry": "#121110",
  "--cherry-deep": "#000000",
  "--cherry-foreground": "#f6f3ec",
  "--primary": "#f3c01d",
  "--primary-foreground": "#16140f",
  "--ring": "#f3c01d",
  "--brand-green": "#f3c01d",
  "--brand-blue": "#121110",
  "--brand-orange": "#f0a228",
} as CSSProperties;

export function embedThemeVars(theme: unknown): CSSProperties | undefined {
  return theme === "pep" ? PEP_THEME_VARS : theme === "gravduro" ? GRAVDURO_THEME_VARS : undefined;
}
