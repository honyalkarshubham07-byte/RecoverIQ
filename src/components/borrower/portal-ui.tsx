import type { ButtonHTMLAttributes, ReactNode } from "react";

export function Shell({ children }: { children: ReactNode }) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-xl flex-col gap-4 px-4 py-6 text-foreground">
      <header className="flex items-center justify-between">
        <span className="text-sm font-semibold tracking-wide">Secure account page</span>
        <span className="text-xs text-muted-foreground">Private to you</span>
      </header>
      {children}
    </main>
  );
}

export function Card({ title, children, className = "", id }: { title?: string; children: ReactNode; className?: string; id?: string }) {
  return (
    <section id={id} className={`rounded-xl border border-border bg-card p-4 text-card-foreground ${className}`}>
      {title ? <h2 className="mb-3 text-sm font-semibold">{title}</h2> : null}
      {children}
    </section>
  );
}

type Variant = "primary" | "outline" | "ghost";
export function Btn({ variant = "primary", className = "", ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  const base = "inline-flex min-h-11 items-center justify-center rounded-lg px-4 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2";
  const style =
    variant === "primary" ? "bg-primary text-primary-foreground hover:opacity-90"
    : variant === "outline" ? "border border-border bg-transparent hover:bg-muted"
    : "bg-transparent text-muted-foreground hover:text-foreground";
  return <button type="button" className={`${base} ${style} ${className}`} {...props} />;
}

export function Notice({ tone = "info", children }: { tone?: "info" | "error" | "good"; children: ReactNode }) {
  const style =
    tone === "error" ? "border-destructive/50 text-destructive"
    : tone === "good" ? "border-emerald-500/50 text-emerald-500"
    : "border-border text-muted-foreground";
  return (
    <p role={tone === "error" ? "alert" : "status"} aria-live="polite" className={`rounded-lg border bg-card px-3 py-2 text-sm ${style}`}>
      {children}
    </p>
  );
}

export function Chip({ tone, children }: { tone: "warn" | "info" | "good" | "muted"; children: ReactNode }) {
  const style =
    tone === "warn" ? "border-amber-500/50 text-amber-500"
    : tone === "good" ? "border-emerald-500/50 text-emerald-500"
    : tone === "info" ? "border-sky-500/50 text-sky-500"
    : "border-border text-muted-foreground";
  return <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium ${style}`}>{children}</span>;
}

export function Row({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-1 text-sm">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="text-right font-medium">{value}</dd>
    </div>
  );
}
