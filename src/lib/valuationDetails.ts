import type { AgentFieldGap } from "./types";

const names: Record<string, string> = {
  elevation: "Elevation (m)",
  slope_degrees: "Slope (degrees)",
  wetlands_within_100m_count: "Wetlands within 100 m",
  nearest_antenna_structure_distance_m: "Distance to nearest antenna (m)",
  nearest_transmission_line_distance_m: "Distance to transmission line (m)",
  antenna_structures_within_500m_count: "Antenna structures within 500 m",
  antenna_structures_within_2km_count: "Antenna structures within 2 km",
  nearbyTowerSaturation: "Estimated tower occupancy",
  total_road_length_within_500m_m: "Road length within 500 m (m)",
  housing_units_density_per_km2: "Housing units per km²",
  poi_count_1km: "Points of interest within 1 km",
  seismic_pga_2pct_50yr_g: "Peak ground acceleration (g)",
  seismic_design_category: "Seismic design category",
  days_above_32c_annual_count: "Days above 32°C per year",
  mean_annual_dry_bulb_temperature_degc: "Mean annual temperature (°C)",
  mean_annual_relative_humidity_pct: "Mean annual humidity (%)",
  avg_retail_electricity_price_industrial_usd_per_kwh: "Industrial electricity ($/kWh)",
  intersects_nhd_area: "Intersects a mapped water body",
  mobile_5g_coverage_class: "5G coverage class",
  lcms_class: "Land cover class",
  tree_canopy_pct: "Tree canopy (%)",
  design_wind_speed_mph: "Design wind speed (mph)",
  golden_eagle_nest_density_index: "Golden eagle nest density",
};

export function fieldLabel(key: string) {
  if (names[key]) return names[key];
  const text = String(key || "Unknown field").replace(/_(m|cm|pct)$/, " ($1)")
    .replace(/_/g, " ").replace(/(\d)(km|m)\b/g, "$1 $2").replace(/([a-z])([A-Z])/g, "$1 $2");
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function fieldValue(value: unknown) {
  if (value == null || value === "" || value === "missing") return "Unavailable";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (typeof value === "number") return value.toLocaleString("en-US", { maximumFractionDigits: 4 });
  return String(value);
}

export function limitations(...lists: AgentFieldGap[][]) {
  const gaps = new Map<string, AgentFieldGap>();
  for (const gap of lists.flat()) {
    if (!gap?.field) continue;
    const key = fieldLabel(gap.field).toLowerCase().replace(/\s*\(for bonus calculation\)/, "").trim();
    if (!gaps.has(key)) gaps.set(key, gap);
  }
  return [...gaps.values()];
}

export function cleanReasoning(text = "") {
  return text.replace(/(?:WARNING|ERROR repaired):[^.]*\./g, "").trim();
}

export const notes = [
  ["Tower occupancy", "Public records identify structures. Confirm available tenant space and structural capacity with the carrier."],
  ["Rent estimates", "The benchmark uses published ranges and site conditions. It does not include verified local lease transactions."],
  ["Signal coverage", "Public coverage data cannot show a carrier’s internal radio models or drive tests."],
] as const;
