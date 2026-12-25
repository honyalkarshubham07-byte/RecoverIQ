"use client";

import { useCallback, useEffect, useState } from "react";
import {
  disputeMessage, httpMessage, linkMessage, nav, otpRequestMessage, requestMessage, verifyMessage,
  type MeData, type Receipt,
} from "./portal-lib";
import { Btn, Card, Notice, Shell } from "./portal-ui";
import { PortalView, type Actions } from "./portal-view";

type LinkResp = { status?: string; masked_phone?: string | null; has_email?: boolean; retry_after_s?: number };
type OtpResp = { ok?: boolean; channel?: "sms" | "email"; sent_to?: string; demo_notice?: string; demo_code?: string; reason?: string; retry_after_s?: number };
type VerifyResp = { ok?: boolean; reason?: string; attempts_left?: number; retry_after_s?: number };
type ActResp = { ok?: boolean; reason?: string; error?: string };

type Stage =
  | { name: "checking" }
  | { name: "blocked"; message: string }
  | { name: "start"; maskedPhone: string | null; hasEmail: boolean }
  | { name: "code"; sentTo: string; resendAt: number; demoNotice?: string; demoCode?: string }
  | { name: "open"; data: MeData };

async function call<T>(path: string, body?: unknown): Promise<{ status: number; data: T | null }> {
  try {
    const post = body !== undefined;
    const res = await fetch(path, {
      method: post ? "POST" : "GET",
      headers: post ? { "Content-Type": "application/json", "x-riq-portal": "1" } : undefined,
      body: post ? JSON.stringify(body) : undefined,
      credentials: "same-origin",
      cache: "no-store",
    });
    const data = (await res.json().catch(() => null)) as T | null;
    return { status: res.status, data };
  } catch {
    return { status: 0, data: null };
  }
}

function useSecondsLeft(until: number | null) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!until) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [until]);
  return until ? Math.max(0, Math.ceil((until - now) / 1000)) : 0;
}

export function PortalApp({ token }: { token: string }) {
  const [stage, setStage] = useState<Stage>({ name: "checking" });
  const [notice, setNotice] = useState<string | null>(null);
  const hintKey = `riq_ok_${token.slice(0, 16)}`;

  const startFlow = useCallback(async (message?: string) => {
    const link = await call<LinkResp>("/api/borrower/link", { token });
    const l = link.data;
    if (link.status !== 200 || !l) {
      setStage({ name: "blocked", message: httpMessage(link.status) });
      return;
    }
    if (l.status !== "ok") {
      setStage({ name: "blocked", message: linkMessage(l.status ?? "invalid", l.retry_after_s) });
      return;
    }
    setNotice(message ?? null);
    setStage({ name: "start", maskedPhone: l.masked_phone ?? null, hasEmail: !!l.has_email });
  }, [token]);

  useEffect(() => {
    let alive = true;
    (async () => {
      let hinted = false;
      try { hinted = sessionStorage.getItem(hintKey) === "1"; } catch { /* storage blocked: ask for the code */ }
      if (hinted) {
        const me = await call<MeData>("/api/borrower/me");
        if (!alive) return;
        if (me.status === 200 && me.data?.summary) { setStage({ name: "open", data: me.data }); return; }
      }
      if (alive) await startFlow();
    })();
    return () => { alive = false; };
  }, [hintKey, startFlow]);

  const forgetHint = () => { try { sessionStorage.removeItem(hintKey); } catch { /* ignore */ } };

  async function sendCode(channel: "sms" | "email"): Promise<string | null> {
    const r = await call<OtpResp>("/api/borrower/otp/request", { token, channel });
    if (r.status !== 200 || !r.data) return httpMessage(r.status);
    if (!r.data.ok) {
      if (r.data.reason && ["expired", "revoked", "invalid", "link_unavailable"].includes(r.data.reason)) {
        setStage({ name: "blocked", message: otpRequestMessage(r.data.reason, r.data.retry_after_s) });
        return null;
      }
      return otpRequestMessage(r.data.reason, r.data.retry_after_s);
    }
    setNotice(null);
    setStage({ name: "code", sentTo: r.data.sent_to ?? "", resendAt: Date.now() + 30_000, demoNotice: r.data.demo_notice, demoCode: r.data.demo_code });
    return null;
  }

  async function verify(code: string): Promise<string | null> {
    const r = await call<VerifyResp>("/api/borrower/otp/verify", { token, code });
    if (r.status !== 200 || !r.data) return httpMessage(r.status);
    if (!r.data.ok) {
      if (r.data.reason === "locked") { setStage({ name: "blocked", message: linkMessage("locked", r.data.retry_after_s) }); return null; }
      return verifyMessage(r.data.reason, r.data.attempts_left, r.data.retry_after_s);
    }
    try { sessionStorage.setItem(hintKey, "1"); } catch { /* ignore */ }
    const me = await call<MeData>("/api/borrower/me");
    if (me.status === 200 && me.data?.summary) { setStage({ name: "open", data: me.data }); return null; }
    return httpMessage(me.status);
  }

  async function restart(message: string) {
    forgetHint();
    setStage({ name: "checking" });
    await startFlow(message);
  }

  async function refresh() {
    const me = await call<MeData>("/api/borrower/me");
    if (me.status === 200 && me.data?.summary) setStage({ name: "open", data: me.data });
    else if (me.status === 401) await restart("Your session ended. Please verify again.");
  }

  const actions: Actions = {
    pay: async () => {
      const r = await call<{ url?: string; error?: string }>("/api/borrower/pay", {});
      if (r.status === 401) { await restart("Your session ended. Please verify again."); return { ok: false, message: "Your session ended." }; }
      if (r.status === 200 && r.data?.url?.startsWith("https://")) {
        nav.go(r.data.url);
        return { ok: true, message: "Opening the secure payment page..." };
      }
      if (r.status === 409) { await refresh(); return { ok: false, message: "This account is already settled." }; }
      return { ok: false, message: "We could not open the payment page. Please try again." };
    },
    receipt: async (ref) => {
      const r = await call<Receipt>(`/api/borrower/receipt/${encodeURIComponent(ref)}`);
      if (r.status === 401) { await restart("Your session ended. Please verify again."); return undefined as never; }
      return r.status === 200 ? r.data : null;
    },
    dispute: async (reason) => {
      const r = await call<ActResp>("/api/borrower/dispute", { reason });
      if (r.status === 401) { await restart("Your session ended. Please verify again."); return { ok: false, message: "Your session ended." }; }
      if (r.data?.ok) { await refresh(); return { ok: true, message: "Your dispute was received. A manager will review it, and reminders are paused meanwhile." }; }
      return { ok: false, message: r.data ? disputeMessage(r.data.reason) : httpMessage(r.status) };
    },
    request: async (kind, note, window) => {
      const r = await call<ActResp>("/api/borrower/request", { kind, note: note.trim() || undefined, window: window || undefined });
      if (r.status === 401) { await restart("Your session ended. Please verify again."); return { ok: false, message: "Your session ended." }; }
      if (r.data?.ok) { await refresh(); return { ok: true, message: "Your request was received. We will contact you within the allowed hours." }; }
      return { ok: false, message: r.data ? requestMessage(r.data.reason) : httpMessage(r.status) };
    },
    logout: async () => {
      await call("/api/borrower/logout", {});
      forgetHint();
      setStage({ name: "checking" });
      await startFlow("You have signed out.");
    },
  };

  if (stage.name === "open") return <Shell><PortalView data={stage.data} actions={actions} /></Shell>;

  return (
    <Shell>
      {notice ? <Notice>{notice}</Notice> : null}
      {stage.name === "checking" ? <Card><p className="text-sm text-muted-foreground" role="status">Checking your link...</p></Card> : null}
      {stage.name === "blocked" ? (
        <Card title="We could not open this page"><p className="text-sm" role="alert">{stage.message}</p></Card>
      ) : null}
      {stage.name === "start" ? <StartCard stage={stage} onSend={sendCode} /> : null}
      {stage.name === "code" ? <CodeCard stage={stage} onVerify={verify} onResend={sendCode} /> : null}
    </Shell>
  );
}

function StartCard({ stage, onSend }: { stage: Extract<Stage, { name: "start" }>; onSend: (c: "sms" | "email") => Promise<string | null> }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function go(c: "sms" | "email") {
    setBusy(true); setError(null);
    const e = await onSend(c);
    if (e) { setError(e); setBusy(false); }
  }
  return (
    <Card title="Confirm it is you">
      <p className="text-sm text-muted-foreground">
        To protect your account, we will send a 6-digit code to {stage.maskedPhone ? <strong className="text-foreground">{stage.maskedPhone}</strong> : "your registered contact"}.
      </p>
      <div className="mt-4 flex flex-col gap-2">
        <Btn disabled={busy} onClick={() => void go("sms")}>{busy ? "Sending..." : "Send code"}</Btn>
        {stage.hasEmail ? <Btn variant="outline" disabled={busy} onClick={() => void go("email")}>Send it to my email instead</Btn> : null}
        {error ? <Notice tone="error">{error}</Notice> : null}
      </div>
    </Card>
  );
}

function CodeCard({ stage, onVerify, onResend }: {
  stage: Extract<Stage, { name: "code" }>;
  onVerify: (code: string) => Promise<string | null>;
  onResend: (c: "sms" | "email") => Promise<string | null>;
}) {
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const left = useSecondsLeft(stage.resendAt);
  return (
    <Card title="Enter your code">
      <p className="text-sm text-muted-foreground">We sent a 6-digit code to <strong className="text-foreground">{stage.sentTo}</strong>. It is valid for 10 minutes.</p>
      {stage.demoNotice ? <div className="mt-3"><Notice>{stage.demoNotice}</Notice></div> : null}
      {stage.demoCode ? <div className="mt-3"><Notice>Demo code: <strong className="text-foreground">{stage.demoCode}</strong> (shown only in demo mode)</Notice></div> : null}
      <form
        className="mt-4 flex flex-col gap-3"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true); setError(null);
          const err = await onVerify(code);
          if (err) { setError(err); setBusy(false); setCode(""); }
        }}
      >
        <label className="flex flex-col gap-1 text-sm">
          6-digit code
          <input
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
            inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]*" maxLength={6}
            className="min-h-11 rounded-lg border border-border bg-background px-3 text-center text-lg tracking-[0.4em]"
          />
        </label>
        <Btn type="submit" disabled={busy || code.length !== 6}>{busy ? "Checking..." : "Continue"}</Btn>
        {error ? <Notice tone="error">{error}</Notice> : null}
      </form>
      <div className="mt-3 flex justify-center">
        <Btn variant="ghost" disabled={left > 0 || busy} onClick={async () => { setError((await onResend("sms")) ?? null); }}>
          {left > 0 ? `Send a new code in ${left}s` : "Send a new code"}
        </Btn>
      </div>
    </Card>
  );
}
