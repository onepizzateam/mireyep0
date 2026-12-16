import { NextRequest, NextResponse } from "next/server";
import { completeMireyeOAuth } from "@/lib/agent/mcp";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const url = new URL("/", request.url);
  const error = request.nextUrl.searchParams.get("error");
  const code = request.nextUrl.searchParams.get("code");
  const state = request.nextUrl.searchParams.get("state");
  if (error || !code || !state) {
    url.searchParams.set("mireye", "connect_error");
    return NextResponse.redirect(url);
  }
  try {
    await completeMireyeOAuth(code, state);
    url.searchParams.set("mireye", "connected");
    return NextResponse.redirect(url);
  } catch (cause) {
    console.error("[Mireye OAuth] callback failed", cause instanceof Error ? cause.message : String(cause));
    url.searchParams.set("mireye", "connect_error");
    return NextResponse.redirect(url);
  }
}
