import { describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "@/server/auth/password";
import { signSessionToken, verifySessionToken } from "@/server/auth/session";
import { checkLoginRateLimit, clearLoginFailures, recordFailedLogin } from "@/server/auth/rate-limit";

const TEST_SECRET = "0123456789abcdef0123456789abcdef";

describe("password scrypt auth", () => {
  it("hashes and verifies a valid password", async () => {
    const hash = await hashPassword("my-secret-pass");
    expect(hash.startsWith("scrypt:")).toBe(true);
    expect(await verifyPassword("my-secret-pass", hash)).toBe(true);
    expect(await verifyPassword("wrong-pass", hash)).toBe(false);
  });

  it("rejects malformed stored hash strings", async () => {
    expect(await verifyPassword("anything", "plain:abc")).toBe(false);
    expect(await verifyPassword("anything", "scrypt:salt:not-hex!")).toBe(false);
  });
});

describe("session JWT", () => {
  it("signs and verifies a valid owner token", async () => {
    const token = await signSessionToken(TEST_SECRET);
    expect(await verifySessionToken(token, TEST_SECRET)).toBe(true);
    expect(await verifySessionToken(token, "ffffffffffffffffffffffffffffffff")).toBe(false);
    expect(await verifySessionToken(token + "tamper", TEST_SECRET)).toBe(false);
  });
});

describe("login rate limiter", () => {
  it("blocks after 5 failed attempts within 15 minutes", () => {
    const ip = "10.0.0.42";
    clearLoginFailures(ip);
    const t0 = 1_700_000_000_000;
    for (let i = 0; i < 5; i++) {
      expect(checkLoginRateLimit(ip, t0 + i * 1000)).toBe(true);
      recordFailedLogin(ip, t0 + i * 1000);
    }
    expect(checkLoginRateLimit(ip, t0 + 10_000)).toBe(false);
    // Window expires after 15 minutes
    expect(checkLoginRateLimit(ip, t0 + 16 * 60 * 1000)).toBe(true);
  });
});
