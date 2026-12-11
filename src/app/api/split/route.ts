import { NextResponse, type NextRequest } from "next/server";
import { modelCallFromEnv, splitWithAi } from "@/server/ai";
import { errorResponse, parseJsonBody, requireViewer } from "@/server/http";
import { createRateLimiter } from "@/server/rateLimit";
import { SplitSchema } from "@/server/schemas";

const splitLimiter = createRateLimiter(10, 60_000);

export async function POST(request: NextRequest) {
  const viewer = requireViewer(request);
  if (viewer instanceof NextResponse) return viewer;
  if (!splitLimiter.tryAcquire(viewer.userId)) {
    return errorResponse({ code: "LIMIT_REACHED", message: "整理太頻繁了，請一分鐘後再試" });
  }
  const body = await parseJsonBody(request, SplitSchema);
  if (!body.ok) return body.response;
  return NextResponse.json({ data: await splitWithAi(body.data.text, modelCallFromEnv()) });
}
