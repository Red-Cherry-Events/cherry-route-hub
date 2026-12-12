import test from "node:test";
import assert from "node:assert/strict";
import { embedThemeVars, GRAVDURO_THEME_VARS, PEP_THEME_VARS } from "./embed-theme";

test("GravDuro chat and sign-in use the approved theme tokens", () => {
  assert.equal(embedThemeVars("gravduro"), GRAVDURO_THEME_VARS);
  assert.deepEqual(GRAVDURO_THEME_VARS, {
    "--cherry": "#121110", "--cherry-deep": "#000000", "--cherry-foreground": "#f6f3ec",
    "--primary": "#f3c01d", "--primary-foreground": "#16140f", "--ring": "#f3c01d",
    "--brand-green": "#f3c01d", "--brand-blue": "#121110", "--brand-orange": "#f0a228",
  });
});
test("PE PLETT keeps its theme and unknown themes use the default", () => {
  assert.equal(embedThemeVars("pep"), PEP_THEME_VARS);
  assert.equal(embedThemeVars("unknown"), undefined);
});
