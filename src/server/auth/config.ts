// Auth configuration from the environment. No "server-only" import: middleware imports this too.

export const SESSION_COOKIE = "hi_session";
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 30; // 30 days: you log in on your phone once a month

export type AuthConfig =
  | { mode: "enabled"; password: string; secret: string }
  /** No password configured in development: the app is open, with a warning banner. */
  | { mode: "disabled" }
  /** Production without a valid password/secret: nothing is reachable until it's fixed. */
  | { mode: "misconfigured"; problem: string };

let devSecret: string | undefined;

export function getAuthConfig(env: Record<string, string | undefined> = process.env): AuthConfig {
  const password = env.APP_PASSWORD ?? "";
  const production = env.NODE_ENV === "production";

  if (!password) {
    return production
      ? { mode: "misconfigured", problem: "APP_PASSWORD is not set." }
      : { mode: "disabled" };
  }
  if (password.length < 8) return { mode: "misconfigured", problem: "APP_PASSWORD must be at least 8 characters." };

  let secret = env.SESSION_SECRET ?? "";
  if (!secret && !production) {
    // Development convenience: a random per-process secret (sessions reset when the server restarts).
    devSecret ??= Array.from(crypto.getRandomValues(new Uint8Array(32)), (b) => b.toString(16).padStart(2, "0")).join("");
    secret = devSecret;
  }
  if (secret.length < 32) {
    return { mode: "misconfigured", problem: "SESSION_SECRET must be set to at least 32 characters (try: openssl rand -hex 32)." };
  }
  return { mode: "enabled", password, secret };
}
