import { cleanReasoning } from "@/lib/valuationDetails";

export function AgentReasoning({ reasoning, count }: { reasoning?: string; count: number }) {
  const text = cleanReasoning(reasoning);
  if (!text) return null;
  return (
    <section className="mx-auto w-full max-w-2xl space-y-3 rounded border border-gray-200 bg-white p-6 text-gray-900">
      <h3 className="text-xs font-medium uppercase">Agent reasoning</h3>
      <p className="whitespace-pre-wrap text-sm">{text}</p>
      {count > 0 && <p className="border-t border-gray-200 pt-3 font-mono text-xs text-gray-600">{count} site {count === 1 ? "field" : "fields"} with reported values</p>}
    </section>
  );
}
