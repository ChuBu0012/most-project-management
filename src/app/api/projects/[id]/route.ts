import { NextRequest, NextResponse } from "next/server";
import { updateProjectSchema } from "@/domain/schemas";
import { withOwnerAuth } from "@/server/http";
import { deleteProject, updateProject } from "@/server/services/project.service";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(req: NextRequest, context: RouteContext) {
  return withOwnerAuth(async () => {
    const { id } = await context.params;
    const body = await req.json();
    const parsed = updateProjectSchema.parse(body);
    const project = await updateProject(id, parsed);
    return NextResponse.json({ project });
  });
}

export async function DELETE(_req: NextRequest, context: RouteContext) {
  return withOwnerAuth(async () => {
    const { id } = await context.params;
    await deleteProject(id);
    return NextResponse.json({ ok: true });
  });
}
