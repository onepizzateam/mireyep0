"use client";
import { useEffect, useRef, useState } from "react";
import type { ScoreResponse } from "@/lib/types";
interface Message { role: "user" | "assistant"; content: string; }
const suggestions = ["What drives this score?", "How should I negotiate?", "What data is missing?", "Explain the benchmark"];
export default function ValuationAssistant({ valuation }: { valuation: ScoreResponse }) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const thread = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (thread.current) thread.current.scrollTop = thread.current.scrollHeight;
  }, [messages, loading]);
  async function send(text = input) {
    if (!text.trim() || loading) return;
    const nextMessages: Message[] = [...messages, { role: "user", content: text.trim() }];
    setMessages(nextMessages); setInput(""); setLoading(true);
    try {
      const response = await fetch("/api/assistant", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ messages: nextMessages, valuation }) });
      const data = await response.json();
      setMessages([...nextMessages, { role: "assistant", content: data.answer ?? data.error ?? "Unable to answer." }]);
    } catch {
      setMessages([...nextMessages, { role: "assistant", content: "I couldn't load an answer. Please try again." }]);
    } finally { setLoading(false); }
  }
  return (
    <section className="mx-auto w-full max-w-2xl space-y-4 rounded border border-gray-200 bg-white p-6 text-gray-900">
      <h3 className="text-xs font-medium uppercase">Valuation assistant</h3>
      {messages.length === 0 ? (
        <div className="grid gap-2 sm:grid-cols-2">
          {suggestions.map(s => (
            <button key={s} type="button" onClick={() => void send(s)}
              className="flex cursor-pointer items-center justify-between rounded border border-gray-200 bg-gray-50 px-3 py-2.5 text-left text-sm hover:border-[#ff6600]">
              {s}<span aria-hidden className="text-[#ff6600]">↗</span>
            </button>
          ))}
        </div>
      ) : (
        <div ref={thread} role="log" className="max-h-72 space-y-4 overflow-y-auto text-sm [overflow-wrap:anywhere]">
          {messages.map((m, i) => (
            <div key={i} className={m.role === "user" ? "rounded bg-gray-50 p-3" : "border-l-2 border-[#ff6600] pl-3"}>
              <p className="mb-1 text-xs font-medium uppercase text-gray-600">{m.role === "user" ? "You" : "SignalRent"}</p>
              <p className="whitespace-pre-wrap">{m.content}</p>
            </div>
          ))}
          {loading && <p className="text-gray-600">Thinking…</p>}
        </div>
      )}
      <form className="flex gap-2" onSubmit={e => { e.preventDefault(); void send(); }}>
        <input aria-label="Ask about this valuation" value={input} onChange={e => setInput(e.target.value)}
          placeholder="Ask about this valuation" className="min-w-0 flex-1 rounded border border-gray-300 px-3 py-2 text-sm focus:outline-[#ff6600]" />
        <button disabled={loading || !input.trim()} className="cursor-pointer rounded bg-black px-5 text-sm font-medium text-white disabled:cursor-default disabled:bg-gray-800">Send</button>
      </form>
    </section>
  );
}
