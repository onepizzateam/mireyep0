import { NextRequest, NextResponse } from "next/server";
import { generatePDFBuffer } from "@/lib/pdf";
import { parseScoreResponse } from "@/lib/response-schema";
import type { ScoreResponse } from "@/lib/types";

export async function POST(request: NextRequest) {
  const parsed = parseScoreResponse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: "Invalid valuation." }, { status: 400 });
  }
  try {
    // Offers and estimates can differ even at identical coordinates.
    const body = parsed.data as ScoreResponse;
    const pdf = await generatePDFBuffer(body);
    return new NextResponse(new Uint8Array(pdf), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="signalrent-report-${body.lat.toFixed(4)}-${body.lng.toFixed(4)}.pdf"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch {
    return NextResponse.json({ ok: false, error: "Could not create report." }, { status: 500 });
  }
}
