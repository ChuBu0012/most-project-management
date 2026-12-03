import { NextRequest, NextResponse } from "next/server";
import {
  deleteLinkSchema,
  linkInputSchema,
  updateLinkSchema,
} from "@/domain/schemas";
import { withOwnerAuth } from "@/server/http";
import {
  createLink,
  deleteLink,
  updateLink,
} from "@/server/services/project.service";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(req: NextRequest, context: RouteContext) {
  return withOwnerAuth(async () => {
    const { id } = await context.params;
    const body = await req.json();
    const parsed = linkInputSchema.parse(body);
    const link = await createLink(id, parsed);
    return NextResponse.json({ link }, { status: 201 });
  });
}

export async function PATCH(req: NextRequest, context: RouteContext) {
  return withOwnerAuth(async () => {
    const { id } = await context.params;
    const body = await req.json();
    const parsed = updateLinkSchema.parse(body);
    const link = await updateLink(id, parsed);
    return NextResponse.json({ link });
  });
}

export async function DELETE(req: NextRequest, context: RouteContext) {
  return withOwnerAuth(async () => {
    const { id } = await context.params;
    const body = await req.json();
    const parsed = deleteLinkSchema.parse(body);
    await deleteLink(id, parsed.linkId);
    return NextResponse.json({ ok: true });
  });
}
