import { Shield } from "lucide-react";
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

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams;
  const initialError =
    params.error === "no-access"
      ? "Your account does not have active access. Contact your administrator."
      : undefined;

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-background p-4">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex items-center gap-2.5">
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
      </div>
    </main>
  );
}
