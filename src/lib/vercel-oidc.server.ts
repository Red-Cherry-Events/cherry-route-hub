// Verifies the identity token a Vercel Function sends when it calls this app.
// Vercel signs the token (RS256) and publishes the public keys, so no shared
// secret has to be stored on either side. Used by the Sea to Sea enquiry
// endpoint to accept only requests that passed the website's bot check.

export type VercelCaller = { teamSlug: string; teamId: string; projectId: string; environments: string[] };

type Jwk = JsonWebKey & { kid?: string };
type FetchLike = (url: string) => Promise<Response>;

const JWKS_TTL_MS = 60 * 60 * 1000;
const LEEWAY_SECONDS = 60;
const jwksCache = new Map<string, { at: number; keys: Jwk[] }>();

const decodePart = (part: string) => {
  const b64 = part.replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
};
const decodeJson = (part: string) => JSON.parse(new TextDecoder().decode(decodePart(part)));

async function loadKeys(issuer: string, fetcher: FetchLike, force: boolean): Promise<Jwk[]> {
  const cached = jwksCache.get(issuer);
  if (cached && !force && Date.now() - cached.at < JWKS_TTL_MS) return cached.keys;
  const res = await fetcher(`${issuer}/.well-known/jwks`);
  if (!res.ok) throw new Error(`jwks ${res.status}`);
  const body = (await res.json()) as { keys?: Jwk[] };
  const keys = Array.isArray(body.keys) ? body.keys : [];
  jwksCache.set(issuer, { at: Date.now(), keys });
  return keys;
}

export function clearVercelOidcCache() { jwksCache.clear(); }

export async function verifyVercelCaller(
  authorization: string | null,
  expected: VercelCaller,
  options: { fetcher?: FetchLike; now?: () => number } = {},
): Promise<{ ok: true; environment: string } | { ok: false; reason: string }> {
  const fail = (reason: string) => ({ ok: false, reason }) as const;
  const token = /^Bearer\s+(\S+)$/i.exec(authorization ?? '')?.[1];
  if (!token) return fail('missing');
  const parts = token.split('.');
  if (parts.length !== 3) return fail('malformed');
  try {
    const header = decodeJson(parts[0]);
    const claims = decodeJson(parts[1]);
    if (header.alg !== 'RS256' || typeof header.kid !== 'string') return fail('algorithm');
    const issuers = ['https://oidc.vercel.com', `https://oidc.vercel.com/${expected.teamSlug}`];
    if (!issuers.includes(claims.iss)) return fail('issuer');
    if (claims.aud !== `https://vercel.com/${expected.teamSlug}`) return fail('audience');
    if (claims.owner_id !== expected.teamId || claims.project_id !== expected.projectId) return fail('project');
    if (!expected.environments.includes(claims.environment)) return fail('environment');
    const now = Math.floor((options.now?.() ?? Date.now()) / 1000);
    if (typeof claims.exp !== 'number' || claims.exp + LEEWAY_SECONDS < now) return fail('expired');
    if (typeof claims.nbf === 'number' && claims.nbf - LEEWAY_SECONDS > now) return fail('not-yet-valid');
    const fetcher = options.fetcher ?? ((url: string) => fetch(url));
    let jwk = (await loadKeys(claims.iss, fetcher, false)).find((k) => k.kid === header.kid);
    if (!jwk) jwk = (await loadKeys(claims.iss, fetcher, true)).find((k) => k.kid === header.kid);
    if (!jwk) return fail('unknown-key');
    const key = await crypto.subtle.importKey('jwk', { kty: jwk.kty, n: jwk.n, e: jwk.e, alg: 'RS256', ext: true }, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
    const valid = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, decodePart(parts[2]), new TextEncoder().encode(`${parts[0]}.${parts[1]}`));
    return valid ? { ok: true, environment: claims.environment } : fail('signature');
  } catch (error) {
    return fail(`error: ${(error as Error).message.slice(0, 80)}`);
  }
}
