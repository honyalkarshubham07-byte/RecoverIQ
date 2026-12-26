"use client";

import { useEffect, useRef, useState } from "react";

const MAX_BYTES = 1_000_000;
const HEADER = "account_number,borrower_ref,full_name,phone,email,address,city,state,pincode,language,branch_name,product,emi_amount,outstanding_amount,overdue_amount,missed_emis,overdue_since";
const COLUMNS: [string, string][] = [
  ["account_number", "required, unique per loan account"], ["borrower_ref", "required, your reference for the borrower"],
  ["full_name", "required"], ["phone", "required, Indian mobile number"], ["email", "optional"], ["address", "optional"],
  ["city", "required"], ["state", "required"], ["pincode", "required, 6 digits"], ["language", "optional: en, hi, mr, kn or gu"],
  ["branch_name", "required, must match an existing branch"], ["product", "required"], ["emi_amount", "required, number"],
  ["outstanding_amount", "required, number"], ["overdue_amount", "required, number"], ["missed_emis", "required, whole number"],
  ["overdue_since", "required, YYYY-MM-DD"],
];

type RowError = { row: number; account?: string; message: string };
type Preview = { ok: true; totalRows: number; validRows: number; invalidRows: number; newAccounts: number; existingAccounts: number; errorCount: number; errors: RowError[] };
type Commit = { ok: true; importId: string; inserted: number; updated: number; unchanged: number; rejected: number; skippedInvalid: number; rescored: number; allocated: number; errors?: RowError[] };
type Failure = { ok?: false; reason?: string; fatal?: string; errors?: RowError[]; error?: string };
type Run = { id: string; filename: string | null; rows_total: number; inserted: number; updated: number; unchanged: number; rejected: number; skipped_invalid: number; created_at: string };

const when = (iso: string) => new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kolkata" });

function failureText(status: number, f: Failure | null): string {
  if (f?.fatal) return f.fatal;
  if (status === 401) return "Your session ended. Please sign in again.";
  if (status === 403) return "Only L1 managers and executives can import a portfolio.";
  if (status === 413) return "The file is too large. The limit is about 1 MB and 1,000 rows.";
  if (status === 415) return "That file type is not supported. Please upload a .csv file.";
  if (status === 422) return "Some rows are invalid. Fix them, or tick \"Skip invalid rows\" to import only the valid ones.";
  if (status === 0) return "We could not reach the service. Check your connection and try again.";
  return "The import service is unavailable. Please try again shortly.";
}

async function api<T>(body: object): Promise<{ status: number; data: T | null }> {
  try {
    const res = await fetch("/api/portfolio/import", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), credentials: "same-origin", cache: "no-store" });
    return { status: res.status, data: (await res.json().catch(() => null)) as T | null };
  } catch {
    return { status: 0, data: null };
  }
}

async function fetchRuns(): Promise<Run[]> {
  try {
    const res = await fetch("/api/portfolio/history", { credentials: "same-origin", cache: "no-store" });
    const d = (await res.json().catch(() => null)) as { runs?: Run[] } | null;
    return res.ok && d?.runs ? d.runs : [];
  } catch {
    return [];
  }
}

export function CsvImportPanel() {
  const [file, setFile] = useState<{ name: string; csv: string } | null>(null);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [result, setResult] = useState<Commit | null>(null);
  const [skipInvalid, setSkipInvalid] = useState(false);
  const [busy, setBusy] = useState<"check" | "import" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [errors, setErrors] = useState<RowError[]>([]);
  const [runs, setRuns] = useState<Run[] | null>(null);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let alive = true;
    void fetchRuns().then((r) => { if (alive) setRuns(r); });
    return () => { alive = false; };
  }, []);

  function reset() {
    setFile(null); setPreview(null); setResult(null); setError(null); setErrors([]); setSkipInvalid(false);
    if (input.current) input.current.value = "";
  }

  async function choose(f: File | undefined) {
    setPreview(null); setResult(null); setError(null); setErrors([]);
    if (!f) { setFile(null); return; }
    if (f.size > MAX_BYTES) { setFile(null); setError("The file is larger than 1 MB. Split it into smaller files (at most 1,000 rows each)."); return; }
    if (f.size === 0) { setFile(null); setError("The file is empty."); return; }
    setFile({ name: f.name, csv: await f.text() });
  }

  async function check() {
    if (!file) return;
    setBusy("check"); setError(null); setErrors([]); setPreview(null);
    const r = await api<Preview | Failure>({ csv: file.csv, mode: "preview", filename: file.name });
    setBusy(null);
    const d = r.data;
    if (r.status === 200 && d && d.ok === true) { setPreview(d); setErrors(d.errors ?? []); return; }
    const f = d && d.ok !== true ? d : null;
    setError(failureText(r.status, f)); setErrors(f?.errors ?? []);
  }

  async function commit() {
    if (!file || !preview) return;
    setBusy("import"); setError(null);
    const r = await api<Commit | Failure>({ csv: file.csv, mode: "commit", skipInvalid, filename: file.name });
    setBusy(null);
    const d = r.data;
    if (r.status === 200 && d && d.ok === true) {
      setResult(d); setPreview(null); setErrors(d.errors ?? []);
      void fetchRuns().then(setRuns);
      return;
    }
    const f = d && d.ok !== true ? d : null;
    setError(failureText(r.status, f)); setErrors(f?.errors ?? []);
  }

  const importCount = preview ? (skipInvalid ? preview.validRows : preview.totalRows) : 0;
  const blocked = !!preview && preview.invalidRows > 0 && !skipInvalid;

  return (
    <div className="flex flex-col gap-4">
      <section className="rounded-xl border border-border bg-card p-4 text-card-foreground">
        <h2 className="text-sm font-semibold">Import a portfolio (CSV)</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Add or update overdue accounts. Every file is checked first and nothing is saved until you confirm. After an import, cases are scored and allocated automatically.
        </p>

        {result ? (
          <div className="mt-4 flex flex-col gap-3" role="status">
            <p className="text-sm font-medium text-emerald-600">Import finished.</p>
            <dl className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
              {([["New accounts", result.inserted], ["Updated", result.updated], ["Unchanged", result.unchanged], ["Rejected", result.rejected + result.skippedInvalid], ["Scored", result.rescored], ["Allocated", result.allocated]] as [string, number][]).map(([k, v]) => (
                <div key={k} className="rounded-lg border border-border p-2"><dt className="text-xs text-muted-foreground">{k}</dt><dd className="text-lg font-semibold tabular-nums">{v}</dd></div>
              ))}
            </dl>
            <button type="button" onClick={reset} className="min-h-11 self-start rounded-lg border border-border px-4 text-sm font-medium hover:bg-muted">Import another file</button>
          </div>
        ) : (
          <div className="mt-4 flex flex-col gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <label className="flex min-h-11 cursor-pointer items-center rounded-lg border border-border px-4 text-sm font-medium hover:bg-muted">
                Choose CSV file
                <input ref={input} type="file" accept=".csv,text/csv" className="sr-only" aria-label="CSV file" onChange={(e) => void choose(e.target.files?.[0])} />
              </label>
              <a href={`data:text/csv;charset=utf-8,${encodeURIComponent(`${HEADER}\n`)}`} download="portfolio-template.csv" className="text-sm underline underline-offset-4">Download the column template</a>
            </div>
            {file ? <p className="text-sm">Selected: <strong>{file.name}</strong></p> : <p className="text-sm text-muted-foreground">Maximum about 1 MB and 1,000 rows.</p>}
            <button type="button" disabled={!file || busy !== null} onClick={() => void check()} className="min-h-11 self-start rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground disabled:cursor-not-allowed disabled:opacity-50">
              {busy === "check" ? "Checking..." : "Check file"}
            </button>
          </div>
        )}

        {error ? <p role="alert" className="mt-3 rounded-lg border border-destructive/50 px-3 py-2 text-sm text-destructive">{error}</p> : null}
      </section>

      {preview ? (
        <section className="rounded-xl border border-border bg-card p-4 text-card-foreground" aria-label="File check result">
          <h2 className="text-sm font-semibold">File check</h2>
          <dl className="mt-3 grid grid-cols-2 gap-2 text-sm sm:grid-cols-5">
            {([["Rows", preview.totalRows], ["Valid", preview.validRows], ["Invalid", preview.invalidRows], ["New accounts", preview.newAccounts], ["Existing accounts", preview.existingAccounts]] as [string, number][]).map(([k, v]) => (
              <div key={k} className="rounded-lg border border-border p-2"><dt className="text-xs text-muted-foreground">{k}</dt><dd className="text-lg font-semibold tabular-nums">{v}</dd></div>
            ))}
          </dl>
          {preview.invalidRows > 0 ? (
            <label className="mt-3 flex items-center gap-2 text-sm">
              <input type="checkbox" checked={skipInvalid} onChange={(e) => setSkipInvalid(e.target.checked)} /> Skip invalid rows
            </label>
          ) : null}
          <p className="mt-3 text-xs text-muted-foreground">
            Importing adds new accounts and updates existing ones, then scores and allocates cases. This screen cannot undo an import.
          </p>
          <button type="button" disabled={busy !== null || importCount === 0 || blocked} onClick={() => void commit()} className="mt-3 min-h-11 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground disabled:cursor-not-allowed disabled:opacity-50">
            {busy === "import" ? "Importing..." : importCount === 0 ? "Nothing to import" : `Import ${importCount} ${skipInvalid && preview.invalidRows > 0 ? "valid " : ""}row${importCount === 1 ? "" : "s"}`}
          </button>
          {blocked ? <p className="mt-2 text-xs text-muted-foreground">Fix the invalid rows, or tick &quot;Skip invalid rows&quot; to import only the valid ones.</p> : null}
        </section>
      ) : null}

      {errors.length > 0 ? (
        <section className="rounded-xl border border-border bg-card p-4 text-card-foreground" aria-label="Row problems">
          <h2 className="text-sm font-semibold">Rows with problems</h2>
          <p className="mt-1 text-xs text-muted-foreground">Row numbers count the header as row 1.{preview && preview.errorCount > errors.length ? ` Showing the first ${errors.length} of ${preview.errorCount}.` : ""}</p>
          <div className="mt-2 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead><tr className="text-xs text-muted-foreground"><th className="py-1 pr-3">Row</th><th className="py-1 pr-3">Account</th><th className="py-1">Problem</th></tr></thead>
              <tbody>{errors.map((e, i) => <tr key={`${e.row}-${i}`} className="border-t border-border"><td className="py-1 pr-3 tabular-nums">{e.row}</td><td className="py-1 pr-3">{e.account ?? "-"}</td><td className="py-1">{e.message}</td></tr>)}</tbody>
            </table>
          </div>
        </section>
      ) : null}

      <section className="rounded-xl border border-border bg-card p-4 text-card-foreground">
        <h2 className="text-sm font-semibold">Columns</h2>
        <p className="mt-1 text-xs text-muted-foreground">The first row must be a header with these names, in any order.</p>
        <ul className="mt-2 grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
          {COLUMNS.map(([name, rule]) => <li key={name}><code className="text-xs">{name}</code> <span className="text-xs text-muted-foreground">{rule}</span></li>)}
        </ul>
      </section>

      <section className="rounded-xl border border-border bg-card p-4 text-card-foreground">
        <h2 className="text-sm font-semibold">Recent imports</h2>
        {runs === null ? <p className="mt-2 text-sm text-muted-foreground">Loading...</p>
          : runs.length === 0 ? <p className="mt-2 text-sm text-muted-foreground">No imports yet.</p>
          : (
            <div className="mt-2 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead><tr className="text-xs text-muted-foreground"><th className="py-1 pr-3">When</th><th className="py-1 pr-3">File</th><th className="py-1 pr-3">Rows</th><th className="py-1 pr-3">New</th><th className="py-1 pr-3">Updated</th><th className="py-1 pr-3">Unchanged</th><th className="py-1">Rejected</th></tr></thead>
                <tbody>{runs.map((r) => (
                  <tr key={r.id} className="border-t border-border">
                    <td className="py-1 pr-3 whitespace-nowrap">{when(r.created_at)}</td><td className="py-1 pr-3">{r.filename ?? "-"}</td>
                    <td className="py-1 pr-3 tabular-nums">{r.rows_total}</td><td className="py-1 pr-3 tabular-nums">{r.inserted}</td>
                    <td className="py-1 pr-3 tabular-nums">{r.updated}</td><td className="py-1 pr-3 tabular-nums">{r.unchanged}</td>
                    <td className="py-1 tabular-nums">{r.rejected + r.skipped_invalid}</td>
                  </tr>))}</tbody>
              </table>
            </div>
          )}
      </section>
    </div>
  );
}
