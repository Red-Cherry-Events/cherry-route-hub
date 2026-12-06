import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { clearVercelOidcCache, verifyVercelCaller } from './vercel-oidc.server';

const expected = { teamSlug: 'acme', teamId: 'team_1', projectId: 'prj_1', environments: ['production'] };
const b64 = (data: Uint8Array | string) => Buffer.from(data as any).toString('base64url');
const pair = await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify']);
const other = await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify']);
const jwk = { ...(await crypto.subtle.exportKey('jwk', pair.publicKey)), kid: 'k1' };
const fetcher = async () => Response.json({ keys: [jwk] });
const now = () => 1_800_000_000_000;
const good = { iss: 'https://oidc.vercel.com/acme', aud: 'https://vercel.com/acme', owner_id: 'team_1', project_id: 'prj_1', environment: 'production', nbf: 1_800_000_000 - 10, exp: 1_800_000_000 + 3600 };
async function token(claims: Record<string, unknown>, key = pair.privateKey, header: Record<string, unknown> = { alg: 'RS256', kid: 'k1', typ: 'JWT' }) {
  const head = `${b64(JSON.stringify(header))}.${b64(JSON.stringify(claims))}`;
  const sig = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, new TextEncoder().encode(head));
  return `Bearer ${head}.${b64(new Uint8Array(sig))}`;
}
const check = async (auth: string | null) => { clearVercelOidcCache(); return verifyVercelCaller(auth, expected, { fetcher, now }); };

describe('Vercel caller verification', () => {
  it('accepts a valid token from the expected project', async () => assert.deepEqual(await check(await token(good)), { ok: true, environment: 'production' }));
  it('accepts the global issuer too', async () => assert.equal((await check(await token({ ...good, iss: 'https://oidc.vercel.com' }))).ok, true));
  it('rejects a missing or malformed token', async () => { assert.equal((await check(null)).ok, false); assert.equal((await check('Bearer nope')).ok, false); assert.equal((await check('Bearer a.b.c')).ok, false); });
  for (const [name, patch] of Object.entries({ issuer: { iss: 'https://evil.test' }, 'other team issuer': { iss: 'https://oidc.vercel.com/other' }, audience: { aud: 'https://vercel.com/other' }, team: { owner_id: 'team_2' }, project: { project_id: 'prj_2' }, environment: { environment: 'preview' }, expiry: { exp: 1_800_000_000 - 3600 }, 'not-before': { nbf: 1_800_000_000 + 3600 } }))
    it(`rejects a wrong ${name}`, async () => assert.equal((await check(await token({ ...good, ...patch }))).ok, false));
  it('rejects a token signed by another key', async () => assert.deepEqual(await check(await token(good, other.privateKey)), { ok: false, reason: 'signature' }));
  it('rejects unsigned and non-RS256 tokens', async () => { assert.equal((await check(await token(good, pair.privateKey, { alg: 'none', kid: 'k1' }))).ok, false); assert.equal((await check(await token(good, pair.privateKey, { alg: 'HS256', kid: 'k1' }))).ok, false); });
  it('rejects an unknown key id', async () => assert.deepEqual(await check(await token(good, pair.privateKey, { alg: 'RS256', kid: 'k2' })), { ok: false, reason: 'unknown-key' }));
  it('rejects a tampered payload', async () => { const t = (await token(good)).split('.'); t[1] = b64(JSON.stringify({ ...good, project_id: 'prj_1', extra: 1 })); assert.equal((await check(t.join('.'))).ok, false); });
});
