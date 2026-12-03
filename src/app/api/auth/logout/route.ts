import { NextResponse } from "next/server";
import { buildSessionCookieOptions, getSessionCookieName } from "@/server/auth/session";

export async function POST() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(getSessionCookieName(), "", buildSessionCookieOptions(0));
  return res;
}
