import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { requireSession, UnauthorizedError } from "@/server/auth/session";

/**
 * Wraps an authenticated API route handler with `requireSession()` and uniform error mapping.
 */
export async function withOwnerAuth<T>(handler: () => Promise<NextResponse<T>>): Promise<NextResponse> {
  try {
    await requireSession();
    return await handler();
  } catch (err) {
    if (err instanceof UnauthorizedError) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (err instanceof ZodError) {
      return NextResponse.json(
        { error: "Validation failed", issues: err.issues },
        { status: 400 },
      );
    }
    if (err instanceof NotFoundError) {
      return NextResponse.json({ error: err.message }, { status: 404 });
    }
    console.error("[api error]", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export class NotFoundError extends Error {
  constructor(message = "Resource not found") {
    super(message);
    this.name = "NotFoundError";
  }
}
