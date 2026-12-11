import { NextResponse, type NextRequest } from "next/server";
import { errorResponse, parseJsonBody, rejectCrossSite } from "@/server/http";
import { LoginSchema } from "@/server/schemas";
import { SESSION_COOKIE, SESSION_TTL_SECONDS, createSession } from "@/server/session";

export async function POST(request: NextRequest) {
  const body = await parseJsonBody(request, LoginSchema);
  if (!body.ok) return body.response;
  const sessionId = createSession(body.data.userId);
  if (!sessionId) return errorResponse({ code: "NOT_FOUND", message: "找不到這個示範帳號" });
  const response = NextResponse.json({ data: { ok: true } });
  response.cookies.set(SESSION_COOKIE, sessionId, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
  return response;
}

export async function DELETE(request: NextRequest) {
  const crossSite = rejectCrossSite(request);
  if (crossSite) return crossSite;
  const response = NextResponse.json({ data: { ok: true } });
  response.cookies.delete(SESSION_COOKIE);
  return response;
}
