/**
 * Website chat sign-in hand-off (PKCE-style). The chat keeps a secret verifier in
 * its own sessionStorage; only h = base64url(sha256(verifier)) ever travels in URLs.
 * The connect tab completes h, and only the verifier can claim it.
 */
export const HANDOFF_STORAGE_KEY = "rca-handoff";
export const CONNECT_TRUSTED_KEY = "rca-connect-trusted";
export const HANDOFF_TTL_MS = 10 * 60 * 1000;

export function isHandoffCode(code: unknown): code is string {
  return typeof code === "string" && /^[A-Za-z0-9_-]{40,64}$/.test(code);
}

function base64url(bytes: Uint8Array): string {
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

async function sha256Bytes(text: string): Promise<Uint8Array> {
  return new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)));
}

export async function sha256Hex(text: string): Promise<string> {
  return Array.from(await sha256Bytes(text), (b) => b.toString(16).padStart(2, "0")).join("");
}

/** Secret kept only in the chat iframe. */
export function newHandoffVerifier(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return base64url(bytes);
}

/** The public value that goes in the /embed/connect?h= URL. */
export async function handoffChallenge(verifier: string): Promise<string> {
  return base64url(await sha256Bytes(verifier));
}

/** Stored hash when the connect tab completes h. */
export async function completedCodeHash(h: string): Promise<string> {
  return sha256Hex(h);
}

/** Hash the claim looks up: only the verifier leads to the completed row. */
export async function claimCodeHash(verifier: string): Promise<string> {
  return sha256Hex(await handoffChallenge(verifier));
}

/** Four-character check both screens show so the rider can match them. */
export async function handoffCheck(h: string): Promise<string> {
  return (await sha256Hex(h)).slice(0, 4).toUpperCase();
}

/** The connect tab completes automatically only when it was opened by this site's chat for this code. */
export function connectNeedsConfirm(trustedCode: string | null, h: string): boolean {
  return trustedCode !== h;
}
