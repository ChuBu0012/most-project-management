import { NextRequest, NextResponse } from "next/server";
import { bulkCreateProjectsSchema } from "@/domain/schemas";
import { withOwnerAuth } from "@/server/http";
import { bulkCreateProjects } from "@/server/services/project.service";

export async function POST(req: NextRequest) {
  return withOwnerAuth(async () => {
    const body = await req.json();
    const parsed = bulkCreateProjectsSchema.parse(body);
    const projects = await bulkCreateProjects(parsed);
    return NextResponse.json({ projects }, { status: 201 });
  });
}
