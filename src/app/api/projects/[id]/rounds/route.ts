import { NextResponse, type NextRequest } from "next/server";
import { parseJsonBody, requireViewer, toResponse } from "@/server/http";
import { SubmitRoundSchema } from "@/server/schemas";
import { submitRound } from "@/server/service";

export async function POST(request: NextRequest, ctx: RouteContext<"/api/projects/[id]/rounds">) {
  const viewer = requireViewer(request);
  if (viewer instanceof NextResponse) return viewer;
  const body = await parseJsonBody(request, SubmitRoundSchema);
  if (!body.ok) return body.response;
  const { id } = await ctx.params;
  return toResponse(submitRound(viewer, id, body.data), 201);
}
