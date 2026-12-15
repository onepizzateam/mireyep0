import { MireyeFields, MireyeFieldValue, MireyeTimeoutError, MireyeError } from "./types";
import { MIREYE_FIELDS } from "@/constants/fields";

// /v1/fetch rejects licensed parcel fields. Preset members don't count
// toward its 50 explicit fields, so all 59 public inputs fit in one lookup.
export const publicFields = MIREYE_FIELDS.filter(field => field !== "parcel_zoning");
const hazardFields = new Set([
  "seismic_pga_2pct_50yr_g", "seismic_design_category", "design_wind_speed_mph",
  "wildfire_annual_frequency", "tornado_annual_frequency", "lightning_annual_flash_days",
  "landslide_susceptibility_index", "soil_shrink_swell_class", "within_floodplain_polygon",
  "slope_degrees",
]);
const explicitFields = publicFields.filter(field => !hazardFields.has(field));

async function fetchSite(lat: number, lng: number): Promise<MireyeFields> {
  const apiKey = process.env.MIREYE_API_KEY;
  if (!apiKey) throw new MireyeError("Missing API key");
  const response = await fetch("https://api.mireye.com/v1/fetch", {
    method: "POST",
    headers: { "X-API-Key": apiKey, "Content-Type": "application/json" },
    body: JSON.stringify({ lat, lng, preset: "natural_hazard", fields: explicitFields }),
    redirect: "error",
    signal: AbortSignal.timeout(45000),
  });
  if (!response.ok) throw new MireyeError(`HTTP ${response.status}`);
  const { fields } = await response.json() as { fields?: Record<string, MireyeFieldValue> };
  if (!publicFields.some(field => fields?.[field]?.value != null)) {
    throw new MireyeError("No site fields returned");
  }
  return Object.fromEntries(MIREYE_FIELDS.map(field => [
    field, field === "parcel_zoning" ? null : fields?.[field]?.value ?? null,
  ])) as unknown as MireyeFields;
}

// Share concurrent lookups and reuse successful site data on warm instances.
const cache = new Map<string, { expires: number; result: Promise<MireyeFields> }>();
const ttl = Number(process.env.SIGNALRENT_EVIDENCE_CACHE_TTL_MS ?? 86_400_000);
export function fetchMireyeFields(lat: number, lng: number): Promise<MireyeFields> {
  const key = `${lat.toFixed(5)}:${lng.toFixed(5)}`;
  const cached = cache.get(key);
  if (cached && cached.expires > Date.now()) return cached.result;
  const result = fetchSite(lat, lng).catch(error => {
    if (cache.get(key)?.result === result) cache.delete(key);
    if (error instanceof Error && error.name === "TimeoutError") throw new MireyeTimeoutError();
    throw error;
  });
  if (cache.size >= 256) cache.delete(cache.keys().next().value!);
  cache.set(key, { expires: Date.now() + ttl, result });
  return result;
}
