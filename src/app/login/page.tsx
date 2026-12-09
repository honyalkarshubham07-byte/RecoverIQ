import { Clock, FileCheck2, Shield, ShieldCheck } from "lucide-react";
import { FadeIn } from "@/components/motion/primitives";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { LoginForm } from "./login-form";

interface LoginPageProps {
  searchParams: Promise<{ error?: string }>;
}

const PILLARS = [
  {
    icon: Clock,
    title: "Fair-practice contact windows",
    detail:
      "Calls and field visits are enforced between 08:00 and 19:00 IST with daily per-case caps.",
  },
  {
    icon: FileCheck2,
    title: "One case, one audit trail",
    detail:
      "Field check-ins, voice notes, promises, disputes, and payment receipts stay in one timeline.",
  },
  {
    icon: ShieldCheck,
    title: "Role-scoped data access",
    detail:
      "Agents, branch managers, regional leads, and executives see only their authorized scope.",
  },
] as const;

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams;
  const initialError =
    params.error === "no-access"
      ? "Your account does not have active access. Contact your administrator."
      : undefined;

  return (
    <div className="grid min-h-screen bg-background lg:grid-cols-[1.05fr_1fr]">
      {/* Desktop institutional panel */}
      <aside className="hidden flex-col justify-between border-r border-sidebar-border bg-sidebar p-10 text-sidebar-foreground lg:flex">
        <div className="flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-lg border border-sidebar-border bg-sidebar-accent text-sidebar-primary">
            <Shield className="size-5" strokeWidth={1.75} aria-hidden="true" />
          </div>
          <div>
            <p className="text-lg font-bold tracking-tight text-sidebar-foreground">
              RecoverIQ
            </p>
            <p className="text-caption text-sidebar-foreground/75">
              Debt Recovery Operations
            </p>
          </div>
        </div>

        <FadeIn className="my-auto max-w-md space-y-8 py-8">
          <div className="space-y-3">
            <p className="label-caps text-sidebar-primary">
              Field &amp; Portfolio Platform
            </p>
            <h1 className="text-page-heading text-sidebar-foreground">
              One case. One trail. Full visibility.
            </h1>
            <p className="text-body-sm text-sidebar-foreground/80">
              Built for compliant field recovery, branch oversight, and
              auditable portfolio governance.
            </p>
          </div>

          <ul className="space-y-5">
            {PILLARS.map((item) => {
              const Icon = item.icon;
              return (
                <li key={item.title} className="flex items-start gap-3.5">
                  <div className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg border border-sidebar-border bg-sidebar-accent text-sidebar-primary">
                    <Icon className="size-4" strokeWidth={1.75} aria-hidden="true" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-sidebar-foreground">
                      {item.title}
                    </p>
                    <p className="mt-0.5 text-body-sm text-sidebar-foreground/75">
                      {item.detail}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        </FadeIn>

        <p className="text-caption text-sidebar-foreground/65">
          Authorized personnel only. Session activity is recorded in the audit log.
        </p>
      </aside>

      {/* Sign-in workspace */}
      <main className="flex flex-col items-center justify-center p-4 sm:p-8">
        <FadeIn className="w-full max-w-sm">
          <div className="mb-6 flex items-center gap-2.5 lg:hidden">
            <div className="flex size-10 items-center justify-center rounded-lg border border-border bg-card text-primary">
              <Shield className="size-5" strokeWidth={1.75} aria-hidden="true" />
            </div>
            <div>
              <h1 className="text-title text-foreground">RecoverIQ</h1>
              <p className="text-caption text-muted-foreground">
                Debt recovery operations
              </p>
            </div>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Sign in</CardTitle>
              <CardDescription>
                Use your bank-issued credentials to continue.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <LoginForm initialError={initialError} />
            </CardContent>
          </Card>

          <p className="mt-4 text-center text-caption text-muted-foreground lg:hidden">
            Authorized personnel only. All activity is logged.
          </p>
        </FadeIn>
      </main>
    </div>
  );
}
