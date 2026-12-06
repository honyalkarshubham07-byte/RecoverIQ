"use client";

import * as React from "react";
import { AlertCircle, LogIn } from "lucide-react";
import { signIn, type LoginState } from "./actions";
import { Button } from "@/components/ui/button";
import { InputField } from "@/components/ui/input";

interface LoginFormProps {
  initialError?: string;
}

export function LoginForm({ initialError }: LoginFormProps) {
  const [state, formAction, isPending] = React.useActionState<
    LoginState,
    FormData
  >(signIn, undefined);

  const errorMessage = state?.error ?? initialError;

  return (
    <form action={formAction} className="flex flex-col gap-4" noValidate>
      {errorMessage ? (
        <div
          role="alert"
          aria-live="polite"
          className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
        >
          <AlertCircle
            className="mt-0.5 size-4 shrink-0"
            strokeWidth={1.75}
            aria-hidden="true"
          />
          <span>{errorMessage}</span>
        </div>
      ) : null}

      <InputField
        name="email"
        type="email"
        label="Work email"
        autoComplete="email"
        required
        disabled={isPending}
      />

      <InputField
        name="password"
        type="password"
        label="Password"
        autoComplete="current-password"
        required
        disabled={isPending}
      />

      <Button
        type="submit"
        size="field"
        disabled={isPending}
        className="mt-2 w-full"
      >
        <LogIn className="size-5" strokeWidth={1.75} aria-hidden="true" />
        <span>{isPending ? "Signing in..." : "Sign in"}</span>
      </Button>
    </form>
  );
}
