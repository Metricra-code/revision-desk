import { NextResponse, type NextRequest } from "next/server";
import { requireViewer, toResponse } from "@/server/http";
import { listProjects } from "@/server/service";

export async function GET(request: NextRequest) {
  const viewer = requireViewer(request);
  if (viewer instanceof NextResponse) return viewer;
  return toResponse(listProjects(viewer));
}
