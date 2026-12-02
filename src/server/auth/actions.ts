"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { getAuthConfig, SESSION_COOKIE, SESSION_MAX_AGE_SECONDS } from "./config";
import { clearFailures, isLockedOut, recordFailure } from "./rate-limit";
import { createSessionToken, passwordMatches, safeNextPath } from "./session";

export type LoginState = { error?: string };

async function clientKey() {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0].trim() || h.get("x-real-ip") || "local";
}

/** Cookies are Secure when the request came in over HTTPS (e.g. through Tailscale Serve). */
async function isHttps() {
  const h = await headers();
  return (h.get("x-forwarded-proto") ?? "").split(",")[0].trim() === "https";
}

export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const config = getAuthConfig();
  if (config.mode !== "enabled") return { error: "Sign-in isn't configured on the server." };

  const key = await clientKey();
  if (isLockedOut(key)) return { error: "Too many attempts. Try again in 15 minutes." };

  const password = formData.get("password");
  if (typeof password !== "string" || !(await passwordMatches(password, config.password))) {
    recordFailure(key);
    await new Promise((r) => setTimeout(r, 400)); // slow down guessing
    return { error: "Wrong password." };
  }

  clearFailures(key);
  const token = await createSessionToken(config.secret, config.password, SESSION_MAX_AGE_SECONDS);
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: await isHttps(),
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
  redirect(safeNextPath(formData.get("next")));
}

export async function logout() {
  (await cookies()).delete(SESSION_COOKIE);
  redirect("/login");
}
