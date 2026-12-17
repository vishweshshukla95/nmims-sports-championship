"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { MessageCircle, X, Send, Loader2, ExternalLink } from "lucide-react";

interface Source {
  title: string;
  url: string;
}

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
  sources?: Source[];
}

const WELCOME: ChatMessage = {
  role: "assistant",
  content:
    "Hi! I'm the Championship Assistant. Ask me about reporting, travel and pick-up, accommodation, meals, eligibility, rules, contacts or match results.",
};

const SUGGESTIONS = [
  "When should teams report?",
  "What documents do I need?",
  "Is pick-up available from the station?",
  "What are the meal timings?",
];

export default function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([WELCOME]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, loading]);

  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  async function ask(question: string) {
    const text = question.trim();
    if (!text || loading) return;

    // Last 3 exchanges (excluding the welcome) give the service follow-up context.
    const history = messages
      .filter((m) => m !== WELCOME)
      .slice(-6)
      .map(({ role, content }) => ({ role, content }));

    setMessages((prev) => [...prev, { role: "user", content: text }]);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text, history }),
      });
      const data = await res.json().catch(() => ({}));
      const answer: string =
        data.answer ?? data.error ?? "Something went wrong. Please try again in a moment.";
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: answer, sources: Array.isArray(data.sources) ? data.sources : [] },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: "I couldn't reach the server. Please check your connection and try again." },
      ]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      {open && (
        <div
          role="dialog"
          aria-label="Championship Assistant"
          className="fixed z-50 bottom-24 right-4 left-4 sm:left-auto sm:w-[380px] max-h-[70vh] flex flex-col rounded-2xl bg-[#161A40] border border-gold/40 shadow-2xl overflow-hidden"
        >
          <div className="flex items-center justify-between px-4 py-3 bg-gradient-to-r from-[#0F122E] to-[#20255A] border-b border-[rgba(217,178,111,0.25)]">
            <div>
              <div className="text-[10px] font-mono font-bold uppercase tracking-widest text-gold">
                Ask the Championship
              </div>
              <div className="text-sm font-serif font-bold text-[#F4EFE3]">Championship Assistant</div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close chat"
              className="p-1.5 rounded-full text-[#AEB3D6] hover:text-gold hover:bg-white/5"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div ref={listRef} className="flex-1 overflow-y-auto px-4 py-4 space-y-3" aria-live="polite">
            {messages.map((m, i) => (
              <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-line ${
                    m.role === "user"
                      ? "bg-gold/90 text-[#0F122E] rounded-br-sm"
                      : "bg-[#0F122E] text-[#F4EFE3] border border-[rgba(217,178,111,0.15)] rounded-bl-sm"
                  }`}
                >
                  {m.content}
                  {m.sources && m.sources.length > 0 && (
                    <div className="mt-2 pt-2 border-t border-[rgba(217,178,111,0.15)] flex flex-wrap gap-1.5">
                      {m.sources.map((s) => (
                        <Link
                          key={s.url + s.title}
                          href={s.url}
                          onClick={() => setOpen(false)}
                          className="inline-flex items-center gap-1 text-[11px] text-gold hover:underline"
                        >
                          <ExternalLink className="w-3 h-3" />
                          {s.title}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}

            {loading && (
              <div className="flex items-center gap-2 text-xs text-[#AEB3D6]">
                <Loader2 className="w-4 h-4 animate-spin text-gold" />
                Looking that up…
              </div>
            )}

            {messages.length === 1 && !loading && (
              <div className="flex flex-wrap gap-2 pt-1">
                {SUGGESTIONS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => ask(q)}
                    className="text-xs px-3 py-1.5 rounded-full border border-gold/40 text-gold-light hover:bg-gold/10"
                  >
                    {q}
                  </button>
                ))}
              </div>
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              ask(input);
            }}
            className="flex items-center gap-2 p-3 border-t border-[rgba(217,178,111,0.2)] bg-[#0F122E]"
          >
            <input
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              maxLength={500}
              placeholder="Type your question…"
              aria-label="Your question"
              className="flex-1 bg-[#161A40] text-sm text-[#F4EFE3] placeholder:text-[#AEB3D6]/60 rounded-full px-4 py-2.5 border border-[rgba(217,178,111,0.2)] focus:outline-none focus:border-gold/60"
            />
            <button
              type="submit"
              disabled={loading || input.trim().length < 2}
              aria-label="Send"
              className="w-10 h-10 rounded-full btn-gold flex items-center justify-center disabled:opacity-40"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? "Close Championship Assistant" : "Open Championship Assistant"}
        aria-expanded={open}
        className="fixed z-50 bottom-5 right-4 w-14 h-14 rounded-full btn-gold shadow-gold-glow flex items-center justify-center"
      >
        {open ? <X className="w-6 h-6" /> : <MessageCircle className="w-6 h-6" />}
      </button>
    </>
  );
}
