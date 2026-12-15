import { fetchMireyeFields } from "@/lib/mireye";
import { MIREYE_FIELDS } from "@/constants/fields";

const originalFetch = global.fetch;
const originalKey = process.env.MIREYE_API_KEY;
const fake = jest.fn();
beforeEach(() => {
  process.env.MIREYE_API_KEY = "offline-test-only";
  global.fetch = fake.mockReset();
});
afterEach(() => {
  global.fetch = originalFetch;
  if (originalKey === undefined) delete process.env.MIREYE_API_KEY;
  else process.env.MIREYE_API_KEY = originalKey;
});

const success = { ok: true, json: async () => ({ fields: {
  elevation: { value: 0 }, within_floodplain_polygon: { value: false },
  slope_degrees: { value: 3.5 },
} }) };

test("combines the public fields in one request and shares repeated lookups", async () => {
  fake.mockResolvedValue(success);
  const [site] = await Promise.all([fetchMireyeFields(1, 2), fetchMireyeFields(1, 2)]);
  await fetchMireyeFields(1, 2);
  expect(fake).toHaveBeenCalledTimes(1);
  const request = fake.mock.calls[0][1];
  expect(request.headers["X-API-Key"]).toBe("offline-test-only");
  const body = JSON.parse(request.body);
  expect(body.preset).toBe("natural_hazard");
  expect(body.fields).toHaveLength(49);
  expect(body.fields).not.toContain("parcel_zoning");
  expect(Object.keys(site)).toHaveLength(MIREYE_FIELDS.length);
  expect(site).toMatchObject({ elevation: 0, within_floodplain_polygon: false, slope_degrees: 3.5, parcel_zoning: null });
});

test("does not cache failed or empty lookups", async () => {
  fake.mockResolvedValueOnce({ ok: false, status: 401 })
    .mockResolvedValueOnce({ ok: true, json: async () => ({ fields: {} }) })
    .mockResolvedValueOnce(success);
  await expect(fetchMireyeFields(3, 4)).rejects.toThrow("401");
  await expect(fetchMireyeFields(3, 4)).rejects.toThrow("No site fields");
  await expect(fetchMireyeFields(3, 4)).resolves.toMatchObject({ elevation: 0 });
});

const mockInvoke = jest.fn();
jest.mock("@langchain/google-genai", () => ({
  ChatGoogleGenerativeAI: class { invoke = mockInvoke; },
}));
jest.mock("@/lib/agent/mcp", () => ({ mcpResource: jest.fn(), mcpTool: jest.fn() }));
jest.mock("@/lib/agent/federal", () => ({
  fetchFederalLayers: async () => ({ opencellid: { cells: [], carriersPresent: [] } }),
}));

test("runs the agent without Redis and stops on missing data", async () => {
  const { graph } = await import("@/lib/agent/graph");
  const { mcpResource, mcpTool } = await import("@/lib/agent/mcp");
  const planner = { content: JSON.stringify({ selectedFields: [], hypotheses: [], rationale: "Test" }) };
  mockInvoke.mockResolvedValueOnce(planner).mockResolvedValueOnce({
    content: JSON.stringify({
      benchmark: { monthlyRange: { min: 100, max: 200 }, annualRange: { min: 1200, max: 2400 },
        siteType: "suburban", scoreBand: "mid", calibrationNote: "Test", baseValue: 150, priceBreakdown: [] },
      leverageSummary: ["Test insight"], dataGaps: [],
    }),
  }).mockResolvedValueOnce(planner);
  fake.mockResolvedValueOnce(success).mockResolvedValueOnce({ ok: false, status: 401 });
  const run = (lat: number) => graph.invoke({ address: "Test", lat, lng: -87, error: null });
  const result = await run(41);
  expect(result.error).toBeFalsy();
  expect(result.result?.rawFields).toMatchObject({ elevation: 0, slope_degrees: 3.5 });
  const failed = await run(42);
  expect(failed.error).toMatch(/Mireye/);
  expect(failed.result).toBeFalsy();
  expect(mcpResource).not.toHaveBeenCalled();
  expect(mcpTool).not.toHaveBeenCalled();
  expect(fake).toHaveBeenCalledTimes(2);
});
