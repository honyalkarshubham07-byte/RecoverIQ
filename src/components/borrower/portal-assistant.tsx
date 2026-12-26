"use client";

import { useEffect, useRef, useState } from "react";
import { HELPER_NOTE, answer, defaultLang, greeting, suggestionsFor, type Action, type Lang } from "./assistant-engine";
import type { MeData } from "./portal-lib";
import { Btn, Card } from "./portal-ui";

type Msg = { id: number; from: "you" | "helper"; text: string; actions?: { label: string; action: Action }[] };

export function Assistant({ data, onAction }: { data: MeData; onAction: (a: Action) => void }) {
  const [lang, setLang] = useState<Lang>(() => defaultLang(data.summary.language));
  const [messages, setMessages] = useState<Msg[]>(() => [{ id: 1, from: "helper", text: greeting(defaultLang(data.summary.language)) }]);
  const [input, setInput] = useState("");
  const nextId = useRef(2);
  const log = useRef<HTMLDivElement>(null);
  const otherLang = data.summary.language === "mr" || data.summary.language === "kn" || data.summary.language === "gu";

  useEffect(() => {
    const el = log.current;
    if (el && typeof el.scrollTo === "function") el.scrollTo({ top: el.scrollHeight });
  }, [messages]);

  function send(raw: string) {
    const text = raw.trim().slice(0, 300);
    if (!text) return;
    const r = answer(text, data, lang);
    const a = nextId.current;
    nextId.current += 2;
    setMessages((m) => [...m.slice(-28), { id: a, from: "you", text }, { id: a + 1, from: "helper", text: r.text, actions: r.actions }]);
    setInput("");
  }

  return (
    <Card title="Ask about your account">
      <div className="mb-2 flex items-center justify-between gap-2">
        <p className="text-xs text-muted-foreground">{HELPER_NOTE[lang]}</p>
        <div className="flex shrink-0 gap-1" role="group" aria-label="Language">
          <Btn variant={lang === "en" ? "primary" : "outline"} className="min-h-8 px-2 text-xs" onClick={() => setLang("en")}>English</Btn>
          <Btn variant={lang === "hi" ? "primary" : "outline"} className="min-h-8 px-2 text-xs" onClick={() => setLang("hi")}>हिन्दी</Btn>
        </div>
      </div>
      {otherLang ? <p className="mb-2 text-xs text-muted-foreground">Replies in your language are coming soon after review. For now they are in English or Hindi.</p> : null}

      <div ref={log} role="log" aria-live="polite" aria-label="Conversation" className="flex max-h-72 flex-col gap-2 overflow-y-auto rounded-lg border border-border p-3">
        {messages.map((m) => (
          <div key={m.id} className={m.from === "you" ? "self-end" : "self-start"}>
            <p className={`max-w-[85%] whitespace-pre-line rounded-lg px-3 py-2 text-sm ${m.from === "you" ? "ml-auto bg-primary text-primary-foreground" : "bg-muted text-foreground"}`}>
              <span className="sr-only">{m.from === "you" ? "You: " : "Helper: "}</span>{m.text}
            </p>
            {m.actions && m.actions.length > 0 ? (
              <div className="mt-1 flex flex-wrap gap-2">
                {m.actions.map((a) => <Btn key={a.label} variant="outline" className="min-h-9" onClick={() => onAction(a.action)}>{a.label}</Btn>)}
              </div>
            ) : null}
          </div>
        ))}
      </div>

      <div className="mt-2 flex flex-wrap gap-2" aria-label="Suggested questions">
        {suggestionsFor(lang, data.summary.case_open).map((s) => <Btn key={s} variant="outline" className="min-h-9 px-3 text-xs" onClick={() => send(s)}>{s}</Btn>)}
      </div>

      <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); send(input); }}>
        <label className="sr-only" htmlFor="assistant-input">Your question</label>
        <input id="assistant-input" value={input} onChange={(e) => setInput(e.target.value)} maxLength={300} placeholder={lang === "hi" ? "अपना सवाल लिखिए" : "Type your question"} className="min-h-11 flex-1 rounded-lg border border-border bg-background px-3 text-sm" />
        <Btn type="submit" disabled={input.trim().length === 0}>{lang === "hi" ? "भेजें" : "Send"}</Btn>
      </form>
    </Card>
  );
}
