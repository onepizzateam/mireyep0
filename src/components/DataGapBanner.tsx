"use client";

import type { AgentFieldGap } from "@/lib/types";
import { fieldLabel } from "@/lib/valuationDetails";

export default function DataGapBanner({ dataGaps }: { dataGaps: AgentFieldGap[] }) {
  if (!dataGaps.length) return null;
  const groups = new Map<string, AgentFieldGap[]>();
  for (const gap of dataGaps) {
    const note = gap.assumption || "No assumption was supplied.";
    const fields = groups.get(note) ?? [];
    fields.push(gap);
    groups.set(note, fields);
  }
  return (
    <details className="group mx-auto w-full max-w-2xl rounded border border-gray-200 bg-[#fffbf5] text-gray-900">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-6">
        <span>
          <span className="block text-xs font-medium uppercase">Data limitations</span>
          <span className="mt-2 block text-sm">{dataGaps.length} {dataGaps.length === 1 ? "field is" : "fields are"} unavailable. Review the assumptions used in the estimate.</span>
        </span>
        <span aria-hidden className="text-xl text-[#ff6600] group-open:rotate-45">+</span>
      </summary>
      <div className="mx-6 divide-y divide-gray-200 border-t border-gray-200 pb-2">
        {[...groups].map(([note, fields]) => (
          <div key={note} className="py-4 text-sm">
            <ul className="space-y-1.5">
              {fields.map(gap => (
                <li key={gap.field} className="flex flex-wrap items-baseline justify-between gap-x-2">
                  <span>{fieldLabel(gap.field)}</span>
                  <span className="text-xs capitalize text-gray-600">{gap.impact} impact</span>
                </li>
              ))}
            </ul>
            <p className="mt-2 text-xs leading-5 text-gray-700">{note}</p>
          </div>
        ))}
      </div>
    </details>
  );
}
