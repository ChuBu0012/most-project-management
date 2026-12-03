import { NextRequest, NextResponse } from "next/server";
import {
  createActionSchema,
  deleteActionSchema,
  updateActionSchema,
} from "@/domain/schemas";
import { withOwnerAuth } from "@/server/http";
import {
  createAction,
  deleteAction,
  updateAction,
} from "@/server/services/project.service";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(req: NextRequest, context: RouteContext) {
  return withOwnerAuth(async () => {
    const { id } = await context.params;
    const body = await req.json();
    const parsed = createActionSchema.parse(body);
    const action = await createAction(id, parsed.title);
    return NextResponse.json({ action }, { status: 201 });
  });
}

export async function PATCH(req: NextRequest, context: RouteContext) {
  return withOwnerAuth(async () => {
    const { id } = await context.params;
    const body = await req.json();
    const parsed = updateActionSchema.parse(body);
    const actions = await updateAction(id, parsed);
    return NextResponse.json({ actions });
  });
}

export async function DELETE(req: NextRequest, context: RouteContext) {
  return withOwnerAuth(async () => {
    const { id } = await context.params;
    const body = await req.json();
    const parsed = deleteActionSchema.parse(body);
    await deleteAction(id, parsed.actionId);
    return NextResponse.json({ ok: true });
  });
}
