import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getServerEnv } from "@/server/env";
import { verifyPassword } from "@/server/auth/password";
import {
  buildSessionCookieOptions,
  getSessionCookieName,
  signSessionToken,
} from "@/server/auth/session";
import {
  checkLoginRateLimit,
  clearLoginFailures,
  recordFailedLogin,
} from "@/server/auth/rate-limit";

const loginSchema = z.object({
  password: z.string().min(1, "Password is required"),
});

function getClientIp(req: NextRequest): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0]?.trim() || "unknown";
  }
  return req.headers.get("x-real-ip") ?? "unknown";
}

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  if (!checkLoginRateLimit(ip)) {
    return NextResponse.json(
      { error: "Too many failed attempts. Please try again later." },
      { status: 429 },
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Password is required" }, { status: 400 });
  }

  const env = getServerEnv();
  const isValid = await verifyPassword(parsed.data.password, env.APP_PASSWORD_HASH);
  if (!isValid) {
    recordFailedLogin(ip);
    // Constant delay on failure to slow brute-force attempts
    await new Promise((resolve) => setTimeout(resolve, 250));
    return NextResponse.json({ error: "Invalid password" }, { status: 401 });
  }

  clearLoginFailures(ip);
  const token = await signSessionToken();
  const res = NextResponse.json({ ok: true });
  res.cookies.set(getSessionCookieName(), token, buildSessionCookieOptions());
  return res;
}
