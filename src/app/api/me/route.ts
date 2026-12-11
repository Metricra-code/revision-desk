import { NextResponse, type NextRequest } from "next/server";
import { requireViewer } from "@/server/http";

export async function GET(request: NextRequest) {
  const viewer = requireViewer(request);
  if (viewer instanceof NextResponse) return viewer;
  return NextResponse.json({ data: viewer });
}
