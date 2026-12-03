import { NextRequest, NextResponse } from "next/server";
import { createProjectSchema } from "@/domain/schemas";
import { withOwnerAuth } from "@/server/http";
import { createProject, listProjects } from "@/server/services/project.service";

export async function GET() {
  return withOwnerAuth(async () => {
    const items = await listProjects();
    return NextResponse.json({ projects: items });
  });
}

export async function POST(req: NextRequest) {
  return withOwnerAuth(async () => {
    const body = await req.json();
    const parsed = createProjectSchema.parse(body);
    const project = await createProject(parsed);
    return NextResponse.json({ project }, { status: 201 });
  });
}
