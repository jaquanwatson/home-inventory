// Signed, stateless session tokens using Web Crypto, so they work in middleware (edge) and in Node.
//
// token = base64url(JSON {iat, exp}) + "." + base64url(HMAC-SHA256(key, payload))
// key   = HMAC-SHA256(SESSION_SECRET, "session-key:" + APP_PASSWORD)
//
// Mixing the password into the key means changing APP_PASSWORD logs out every existing session.

const encoder = new TextEncoder();

function base64url(bytes: Uint8Array): string {
  let binary = "";
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64url(text: string): Uint8Array<ArrayBuffer> | null {
  if (!/^[A-Za-z0-9_-]*$/.test(text)) return null;
  const binary = atob(text.replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(binary, (c) => c.charCodeAt(0));
}

async function hmacKey(raw: Uint8Array<ArrayBuffer>, usages: KeyUsage[]) {
  return crypto.subtle.importKey("raw", raw, { name: "HMAC", hash: "SHA-256" }, false, usages);
}

async function sessionKey(secret: string, password: string) {
  const base = await hmacKey(encoder.encode(secret), ["sign"]);
  const derived = new Uint8Array(await crypto.subtle.sign("HMAC", base, encoder.encode(`session-key:${password}`)));
  return hmacKey(derived, ["sign", "verify"]);
}

export type SessionPayload = { iat: number; exp: number };

export async function createSessionToken(
  secret: string,
  password: string,
  maxAgeSeconds: number,
  now = Date.now(),
): Promise<string> {
  const iat = Math.floor(now / 1000);
  const payload = base64url(encoder.encode(JSON.stringify({ iat, exp: iat + maxAgeSeconds })));
  const sig = await crypto.subtle.sign("HMAC", await sessionKey(secret, password), encoder.encode(payload));
  return `${payload}.${base64url(new Uint8Array(sig))}`;
}

/** Returns the payload if the token is authentic and unexpired, otherwise null. */
export async function verifySessionToken(
  token: string | undefined,
  secret: string,
  password: string,
  now = Date.now(),
): Promise<SessionPayload | null> {
  if (!token || token.length > 512) return null;
  const [payload, sig, extra] = token.split(".");
  if (!payload || !sig || extra !== undefined) return null;
  const sigBytes = fromBase64url(sig);
  if (!sigBytes) return null;

  // crypto.subtle.verify compares in constant time.
  const valid = await crypto.subtle.verify("HMAC", await sessionKey(secret, password), sigBytes, encoder.encode(payload));
  if (!valid) return null;

  try {
    const bytes = fromBase64url(payload);
    const data = bytes && JSON.parse(new TextDecoder().decode(bytes));
    if (typeof data?.exp !== "number" || typeof data?.iat !== "number") return null;
    if (data.exp * 1000 <= now) return null;
    return { iat: data.iat, exp: data.exp };
  } catch {
    return null;
  }
}

/** Constant-time password check: compares SHA-256 digests so length differences don't leak. */
export async function passwordMatches(input: string, expected: string): Promise<boolean> {
  const [a, b] = await Promise.all([
    crypto.subtle.digest("SHA-256", encoder.encode(input)),
    crypto.subtle.digest("SHA-256", encoder.encode(expected)),
  ]);
  const x = new Uint8Array(a);
  const y = new Uint8Array(b);
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x[i] ^ y[i];
  return diff === 0;
}

/** Only allow redirects to local paths ("/items?q=x"), never to other sites ("//evil.com"). */
export function safeNextPath(next: unknown): string {
  if (typeof next !== "string" || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return "/";
  if (next.startsWith("/login")) return "/";
  return next.slice(0, 2000);
}
