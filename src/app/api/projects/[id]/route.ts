import { NextResponse, type NextRequest } from "next/server";
import { requireViewer, toResponse } from "@/server/http";
import { getProjectDetail } from "@/server/service";

export async function GET(request: NextRequest, ctx: RouteContext<"/api/projects/[id]">) {
  const viewer = requireViewer(request);
  if (viewer instanceof NextResponse) return viewer;
  const { id } = await ctx.params;
  return toResponse(getProjectDetail(viewer, id));
}
