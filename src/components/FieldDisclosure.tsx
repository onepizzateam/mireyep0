import type { SiteScore } from "@/lib/types";
import { displayFieldName } from "@/lib/display";
import { fieldLabel, fieldValue, notes } from "@/lib/valuationDetails";

export default function FieldDisclosure({ score }: { score: SiteScore }) {
  return (
    <details className="group mx-auto w-full max-w-2xl rounded border border-gray-200 bg-white text-gray-900">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-6">
        <span className="text-xs font-medium uppercase">How we calculated this</span>
        <span aria-hidden className="text-xl leading-4 group-open:rotate-45">+</span>
      </summary>
      <div className="space-y-6 px-6 pb-6">
        {Object.values(score.dimensions).map(d => (
          <section key={d.label} className="border-t border-gray-200 pt-4">
            <div className="mb-3 flex items-baseline justify-between gap-2">
              <h4 className="text-sm font-semibold">{d.label}</h4>
              <span className="shrink-0 font-mono text-xs">{Math.round(d.weight * 100)}% weight</span>
            </div>
            <div className="divide-y divide-gray-200 rounded bg-gray-50 px-4">
              {d.topFields.filter(Boolean).map((f, i) => (
                <div key={i} className="py-3 text-sm [overflow-wrap:anywhere]">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                    <span>{fieldLabel(displayFieldName(f))}</span>
                    <span className="font-mono font-medium">{fieldValue(f.value)}</span>
                  </div>
                  <p className="mt-1 text-xs leading-5 text-gray-600">
                    <span className="capitalize">{f.impact} impact</span> · {f.explanation}
                  </p>
                </div>
              ))}
            </div>
          </section>
        ))}
        <section className="space-y-3 border-t border-gray-200 pt-4">
          <h4 className="text-xs font-medium uppercase">Methodology notes</h4>
          {notes.map(([title, text]) => <p key={title} className="text-sm"><strong>{title}. </strong>{text}</p>)}
        </section>
      </div>
    </details>
  );
}
