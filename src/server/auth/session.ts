import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { getServerEnv } from "@/server/env";

const SESSION_DURATION_SECONDS = 60 * 60 * 24 * 30; // 30 days

export function getSessionCookieName(): string {
  return process.env.NODE_ENV === "production" ? "__Host-session" : "session";
}

function getSecretKey(secretOverride?: string): Uint8Array {
  const secret = secretOverride ?? getServerEnv().SESSION_SECRET;
  return new TextEncoder().encode(secret);
}

/**
 * Signs a stateless HS256 owner session JWT.
 */
export async function signSessionToken(secretOverride?: string): Promise<string> {
  return new SignJWT({ role: "owner" })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject("owner")
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DURATION_SECONDS}s`)
    .sign(getSecretKey(secretOverride));
}

/**
 * Verifies an HS256 owner session JWT. Returns true only when valid and unexpired.
 */
export async function verifySessionToken(token: string, secretOverride?: string): Promise<boolean> {
  try {
    const { payload } = await jwtVerify(token, getSecretKey(secretOverride), {
      algorithms: ["HS256"],
      subject: "owner",
    });
    return payload.role === "owner";
  } catch {
    return false;
  }
}

/**
 * Reads the request session cookie and verifies it. Throws an AuthError if invalid.
 */
export async function hasValidSession(): Promise<boolean> {
  const store = await cookies();
  const token = store.get(getSessionCookieName())?.value;
  if (!token) return false;
  return verifySessionToken(token);
}

export class UnauthorizedError extends Error {
  constructor(message = "Unauthorized") {
    super(message);
    this.name = "UnauthorizedError";
  }
}

export async function requireSession(): Promise<void> {
  const valid = await hasValidSession();
  if (!valid) {
    throw new UnauthorizedError();
  }
}

export function buildSessionCookieOptions(maxAge = SESSION_DURATION_SECONDS) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge,
  };
}
