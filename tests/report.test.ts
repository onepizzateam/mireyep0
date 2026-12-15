import { PDFDocument } from "pdf-lib";
import { NextRequest } from "next/server";
import { POST } from "@/app/api/report/route";
import { fieldValue, limitations } from "@/lib/valuationDetails";

const dimension = { raw: 70, label: "Test", weight: 1 / 3, topFields: [] };
const snapshot = {
  ok: true, address: "Test site", displayAddress: "Test site", lat: 0, lng: 0,
  score: {
    baseline: 70, multiplier: 1, composite: 70, final: 70, siteType: "urban",
    dimensions: { coverageNecessity: dimension, subscriberValue: dimension, constructionCost: dimension },
    permittingFriction: { multiplierRaw: 1, flags: [] }, dataGaps: [],
  },
  benchmark: {
    monthlyRange: { min: 2500, max: 3500 }, annualRange: { min: 30000, max: 42000 },
    siteType: "urban", scoreBand: "mid", calibrationNote: "Example", baseValue: 3000, priceBreakdown: [],
  },
  leverageSummary: ["Review the assumptions."], rawFields: { elevation: 0, intersects_wetland: false },
  dataGaps: [], processingMs: 1, reasoning: "Long text — × ≥ ".repeat(150),
};

function download(body: unknown) {
  return POST(new NextRequest("http://localhost/api/report", { method: "POST", body: JSON.stringify(body) }));
}

test("generates distinct private PDFs at the same coordinates without a payment or lookup", async () => {
  for (const displayAddress of ["Site A", "Site B"]) {
    const response = await download({ ...snapshot, displayAddress });
    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Type")).toBe("application/pdf");
    expect(response.headers.get("Cache-Control")).toContain("no-store");
    const doc = await PDFDocument.load(await response.arrayBuffer());
    expect(doc.getTitle()).toContain(displayAddress);
    expect(doc.getPageCount()).toBeGreaterThan(1);
  }
  expect((await download({})).status).toBe(400);
});

test("keeps zero and false values and merges duplicate missing fields", () => {
  expect(fieldValue(0)).toBe("0");
  expect(fieldValue(false)).toBe("No");
  const gap = { field: "soil_drainage_class", assumption: "Unknown", impact: "medium" as const };
  expect(limitations([gap], [{ ...gap, field: "Soil drainage class" }])).toEqual([gap]);
});
