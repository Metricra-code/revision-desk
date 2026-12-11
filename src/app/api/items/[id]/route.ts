import { NextResponse, type NextRequest } from "next/server";
import { parseJsonBody, requireViewer, toResponse } from "@/server/http";
import { UpdateItemSchema } from "@/server/schemas";
import { updateItemStatus } from "@/server/service";

export async function PATCH(request: NextRequest, ctx: RouteContext<"/api/items/[id]">) {
  const viewer = requireViewer(request);
  if (viewer instanceof NextResponse) return viewer;
  const body = await parseJsonBody(request, UpdateItemSchema);
  if (!body.ok) return body.response;
  const { id } = await ctx.params;
  return toResponse(updateItemStatus(viewer, id, body.data.status));
}
