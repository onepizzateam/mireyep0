import { NextResponse } from "next/server";
import { startMireyeOAuth } from "@/lib/agent/mcp";

export const runtime = "nodejs";

export async function GET() {
  try {
    const authorizationUrl = await startMireyeOAuth();
    return NextResponse.redirect(authorizationUrl);
  } catch (error) {
    console.error("[Mireye OAuth] unable to start authorization", error instanceof Error ? error.message : String(error));
    return NextResponse.redirect(new URL("/?mireye=connect_error", process.env.MIREYE_OAUTH_REDIRECT_URI ?? "https://signalrent.vercel.app/api/mireye/oauth/callback"));
  }
}
