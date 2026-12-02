import { describe, expect, it } from "vitest";
import { getAuthConfig } from "./config";

const secret = "a".repeat(32);

describe("getAuthConfig", () => {
  it("is disabled in development without a password", () => {
    expect(getAuthConfig({ NODE_ENV: "development" })).toEqual({ mode: "disabled" });
  });

  it("fails closed in production without a password or secret", () => {
    expect(getAuthConfig({ NODE_ENV: "production" }).mode).toBe("misconfigured");
    expect(getAuthConfig({ NODE_ENV: "production", APP_PASSWORD: "longenough" }).mode).toBe("misconfigured");
    expect(getAuthConfig({ NODE_ENV: "production", APP_PASSWORD: "longenough", SESSION_SECRET: "short" }).mode).toBe("misconfigured");
  });

  it("rejects short passwords", () => {
    expect(getAuthConfig({ NODE_ENV: "production", APP_PASSWORD: "short", SESSION_SECRET: secret })).toMatchObject({
      mode: "misconfigured",
      problem: expect.stringContaining("8 characters"),
    });
  });

  it("is enabled with a password and secret", () => {
    expect(getAuthConfig({ NODE_ENV: "production", APP_PASSWORD: "longenough", SESSION_SECRET: secret })).toEqual({
      mode: "enabled",
      password: "longenough",
      secret,
    });
  });

  it("generates a stable dev secret when none is set", () => {
    const a = getAuthConfig({ NODE_ENV: "development", APP_PASSWORD: "longenough" });
    const b = getAuthConfig({ NODE_ENV: "development", APP_PASSWORD: "longenough" });
    expect(a.mode).toBe("enabled");
    expect(a).toEqual(b);
  });
});
