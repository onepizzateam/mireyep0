import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import type { ScoreResponse } from "./types";
import { cleanReasoning, fieldLabel, fieldValue, limitations, notes } from "./valuationDetails";
import { displayFieldName } from "./display";

const fieldGroups: Record<string, string> = {
  antenna_structures_within_500m_count: "Coverage Necessity",
  antenna_structures_within_2km_count: "Coverage Necessity",
  nearest_antenna_structure_distance_m: "Coverage Necessity",
  nearest_antenna_structure_height_m: "Coverage Necessity",
  nearest_antenna_structure_type: "Coverage Necessity",
  mobile_5g_coverage_class: "Coverage Necessity",
  nearest_major_road_distance_m: "Coverage Necessity",
  nearest_major_road_class: "Coverage Necessity",
  elevation: "Coverage Necessity",
  nearest_hospital_distance_m: "Coverage Necessity",
  nearest_school_distance_m: "Coverage Necessity",
  nearest_urban_area_distance_m: "Coverage Necessity",
  housing_units_within_1km: "Subscriber Value",
  housing_units_density_per_km2: "Subscriber Value",
  poi_count_1km: "Subscriber Value",
  total_road_length_within_500m_m: "Subscriber Value",
  nearest_lodging_distance_m: "Subscriber Value",
  slope_degrees: "Construction Cost",
  bedrock_depth_cm: "Construction Cost",
  soil_drainage_class: "Construction Cost",
  soil_shrink_swell_class: "Construction Cost",
  within_floodplain_polygon: "Construction Cost",
  seismic_pga_2pct_50yr_g: "Construction Cost",
  seismic_design_category: "Construction Cost",
  design_wind_speed_mph: "Construction Cost",
  landslide_susceptibility_index: "Construction Cost",
  lightning_annual_flash_days: "Construction Cost",
  wildfire_annual_frequency: "Construction Cost",
  tornado_annual_frequency: "Construction Cost",
  nearest_transmission_line_distance_m: "Construction Cost",
  nearest_substation_distance_m: "Construction Cost",
  nearest_substation_status: "Construction Cost",
  fiber_broadband_available: "Construction Cost",
  fiber_provider_count: "Construction Cost",
  nearest_road_surface: "Construction Cost",
  coast_distance_m: "Construction Cost",
  mean_annual_relative_humidity_pct: "Construction Cost",
  days_above_32c_annual_count: "Construction Cost",
  mean_annual_snow_cover_days: "Construction Cost",
  mean_annual_dry_bulb_temperature_degc: "Construction Cost",
  avg_retail_electricity_price_industrial_usd_per_kwh: "Construction Cost",
  intersects_nhd_area: "Construction Cost",
  intersects_wetland: "Permitting Friction",
  wetlands_within_100m_count: "Permitting Friction",
  nearest_wetland_distance_m: "Permitting Friction",
  intersects_protected_area: "Permitting Friction",
  protected_area_gap_status: "Permitting Friction",
  intersects_conservation_easement: "Permitting Friction",
  intersects_critical_habitat: "Permitting Friction",
  critical_habitat_status: "Permitting Friction",
  land_use_class: "Permitting Friction",
  parcel_zoning: "Permitting Friction",
  lcms_class: "Permitting Friction",
  tree_canopy_pct: "Permitting Friction",
  surface_management_agency: "Permitting Friction",
  special_use_airspace_type: "Permitting Friction",
  nearest_airport_distance_m: "Permitting Friction",
  golden_eagle_nest_density_index: "Permitting Friction",
  primary_building_height_m: "Permitting Friction",
  nearest_class_i_area_distance_m: "Permitting Friction",
};

export async function generatePDFBuffer(data: ScoreResponse): Promise<Buffer> {
  const doc = await PDFDocument.create();
  const [sans, bold, mono] = await Promise.all(
    [StandardFonts.Helvetica, StandardFonts.HelveticaBold, StandardFonts.CourierBold].map(f => doc.embedFont(f))
  );
  doc.setTitle("SignalRent | " + data.displayAddress);
  const ink = rgb(.067, .094, .153), gray = rgb(.32, .36, .42);
  const orange = rgb(1, .4, 0), line = rgb(.88, .89, .91), white = rgb(1, 1, 1);
  const { score, benchmark: b } = data;
  const date = new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
  const money = (n: number) => n.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
  const range = (r: { min: number; max: number }) => money(r.min) + " – " + money(r.max);
  const supported = new Set(sans.getCharacterSet());
  const clean = (s: string) => Array.from(String(s).normalize("NFKC").replace(/−/g, "-").replace(/→/g, " to ").replace(/\s+/g, " ").trim())
    .map(ch => supported.has(ch.codePointAt(0)!) ? ch : "?").join("");
  let page: PDFPage;
  let y = 0, section = "";
  function rect(x: number, top: number, width: number, height: number, color = line, border = false) {
    page.drawRectangle({ x, y: 792 - top - height, width, height, color, borderColor: line, borderWidth: border ? .8 : 0 });
  }
  function text(s: string, x: number, top: number, size = 10, font = sans, color = ink, right = false) {
    const value = clean(s);
    page.drawText(value, { x: right ? x - font.widthOfTextAtSize(value, size) : x, y: 792 - top - size, size, font, color });
  }
  function wrap(s: string, width: number, size: number, font: PDFFont = sans) {
    const lines: string[] = [];
    let current = "";
    for (const word of clean(s).split(" ")) {
      const next = current ? current + " " + word : word;
      if (font.widthOfTextAtSize(next, size) <= width) { current = next; continue; }
      if (current) lines.push(current);
      current = "";
      for (const ch of word) {
        if (font.widthOfTextAtSize(current + ch, size) > width) { lines.push(current); current = ""; }
        current += ch;
      }
    }
    if (current) lines.push(current);
    return lines;
  }
  function start(title: string) {
    section = title;
    page = doc.addPage([612, 792]);
    text("SignalRent", 44, 28, 16, bold);
    rect(129, 41, 4, 4, orange);
    text(title.toUpperCase(), 568, 33, 9, bold, gray, true);
    rect(44, 57, 524, 1);
    rect(44, 744, 524, 1);
    text("Generated " + date + " UTC    /    Estimate only. Verify site conditions before negotiating.", 44, 756, 8.5, sans, gray);
    y = 77;
  }
  function room(h: number) { if (y + h > 727) start(section); }
  function paragraph(s: string, size = 10.5, font = sans, color = ink, inset = 0) {
    const lines = wrap(s, 524 - inset, size, font);
    const step = size * 1.4;
    room(Math.min(lines.length, 5) * step);
    for (const l of lines) { room(step); text(l, 44 + inset, y, size, font, color); y += step; }
    y += 7;
  }
  function heading(title: string, min = 65) {
    room(min);
    y += 9;
    rect(44, y, 524, .8);
    text(title.toUpperCase(), 44, y + 12, 9, bold);
    y += 35;
  }
  function row(label: string, value: string, detail = "") {
    const left = wrap(label, 300, 10, bold);
    const right = wrap(value, 188, 10, mono);
    const sub = wrap(detail, 498, 9.5);
    const h = 14 + 13 * Math.max(left.length, right.length) + 13 * sub.length;
    if (h > 560) { paragraph(label, 10, bold); paragraph(value); paragraph(detail); return; }
    room(h);
    rect(44, y, 524, h, rgb(.977, .98, .985));
    left.forEach((l, i) => text(l, 56, y + 6 + 13 * i, 10, bold));
    right.forEach((l, i) => text(l, 556, y + 6 + 13 * i, 10, mono, ink, true));
    sub.forEach((l, i) => text(l, 56, y + 6 + 13 * (Math.max(left.length, right.length) + i), 9.5, sans, gray));
    y += h;
    rect(44, y - .6, 524, .6);
  }

  start("Valuation snapshot");
  paragraph(data.displayAddress, 19, bold);
  paragraph([data.lat.toFixed(5) + ", " + data.lng.toFixed(5), score.siteType.toUpperCase(), data.carrier].filter(Boolean).join("    /    "), 10, mono, gray);
  y += 8;
  room(227);
  rect(44, y, 524, 211, white, true);
  text("SITE SCORE", 61, y + 16, 9, bold);
  text(String(Math.round(score.baseline)), 60, y + 30, 31, mono, orange);
  text("/ 100", 125, y + 45, 12, mono);
  rect(228, y + 15, .8, 58);
  text("MONTHLY RENT ESTIMATE", 248, y + 16, 9, bold);
  const monthly = range(b.monthlyRange);
  text(monthly, 248, y + 31, Math.min(20, 298 / mono.widthOfTextAtSize(monthly, 1)), mono, orange);
  text(range(b.annualRange) + " per year", 248, y + 59, 10);
  text("Leverage-adjusted score   " + score.composite.toFixed(1) + "       /       Permitting multiplier   " + score.multiplier.toFixed(2) + "×", 61, y + 86, 10, mono);
  rect(61, y + 110, 490, .7);
  Object.values(score.dimensions).forEach((d, i) => {
    const t = y + 124 + 25 * i;
    text(d.label, 61, t, 10, bold);
    text(Math.round(d.weight * 100) + "% weight", 202, t, 9, sans, gray);
    rect(280, t + 5, 230, 2);
    rect(280, t + 5, 230 * Math.min(1, Math.max(0, d.raw / 100)), 2, ink);
    text(String(Math.round(d.raw)), 550, t - 1, 11, mono, ink, true);
  });
  y += 224;
  paragraph(b.calibrationNote);
  if (data.geocodeWarning) paragraph(data.geocodeWarning, 10, bold);
  heading("Negotiating position", 90);
  for (const insight of data.leverageSummary) {
    room(42);
    rect(44, y + 2, 3, 12, orange);
    paragraph(insight, 10.5, sans, ink, 13);
  }
  const rate = data.rateComparison, buyout = data.buyoutComparison;
  if (rate) row("Monthly offer", money(rate.offeredRate), rate.message);
  if (buyout) row("Buyout offer", money(buyout.buyoutAmount), buyout.message);

  const reasoning = cleanReasoning(data.reasoning);
  const fitsOverview = reasoning && y + 45 + wrap(reasoning, 524, 10.5).length * 15 <= 727;
  if (fitsOverview) { heading("Agent reasoning"); paragraph(reasoning); }

  start("Valuation details");
  paragraph("How the estimate was calculated", 18, bold);
  row("Monthly base value", money(b.baseValue));
  for (const a of b.priceBreakdown) {
    if (!a || !Number.isFinite(a.amount)) continue;
    const sign = a.direction === "negative" ? "-" : a.direction === "positive" ? "+" : "";
    const percent = Number.isFinite(a.percent) ? sign + Math.round(Math.abs(a.percent) * 100) + "%  ·  " : "";
    row(a.label || fieldLabel(a.fieldName), percent + sign + money(Math.abs(a.amount)), a.fieldName ? fieldLabel(a.fieldName) : "");
  }
  row("Monthly range", monthly);
  if (reasoning && !fitsOverview) { heading("Agent reasoning", 120); paragraph(reasoning); }
  if (score.permittingFriction.flags.length) {
    heading("Permitting factors");
    for (const flag of score.permittingFriction.flags) paragraph(fieldLabel(flag));
  }
  heading("Score calculation", 100);
  paragraph("The weighted scores give a baseline of " + score.baseline.toFixed(1) + " out of 100. Multiplying by " + score.multiplier.toFixed(2) + " gives " + score.composite.toFixed(1) + " before the 100-point cap.");
  for (const d of Object.values(score.dimensions)) {
    if (!d.topFields.length) continue;
    heading(d.label, 35 + Math.min(3, d.topFields.length) * 40);
    for (const f of d.topFields.filter(Boolean)) row(fieldLabel(displayFieldName(f)), fieldValue(f.value), f.impact + " impact  ·  " + f.explanation);
  }
  const gaps = limitations(data.dataGaps, score.dataGaps);
  if (gaps.length) {
    heading("Data limitations", 100);
    for (const gap of gaps) row(fieldLabel(gap.field), gap.impact + " impact", gap.assumption);
  }
  heading("Methodology notes", 155);
  for (const [label, note] of notes) paragraph(label + ". " + note, 10, sans, gray);
  const raw = Object.entries(data.rawFields ?? {}).filter(([, value]) => value != null);
  if (raw.length) {
    if (y > 410) start("Site measurements");
    else { section = "Site measurements"; y += 16; }
    paragraph("Reported site data", 18, bold);
    paragraph("This snapshot includes " + raw.length + " reported fields. Missing measurements are excluded. A zero is a reported value.", 10.5, sans, gray);
    const groups = new Map<string, typeof raw>();
    for (const entry of raw) {
      const group = fieldGroups[entry[0]] ?? "Other measurements";
      if (!groups.has(group)) groups.set(group, []);
      groups.get(group)!.push(entry);
    }
    for (const [label, fields] of groups) {
      heading(label, 100);
      for (const [key, value] of fields) {
        if (y + 28 > 727) heading(label + " (continued)");
        row(fieldLabel(key), fieldValue(value));
      }
    }
  }
  const pages = doc.getPages();
  pages.forEach((p, i) => { page = p; text((i + 1) + " / " + pages.length, 568, 755, 9, mono, ink, true); });
  return Buffer.from(await doc.save());
}
