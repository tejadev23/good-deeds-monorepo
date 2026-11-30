"use client";

import { CheckCircleLinear, DangerCircleLinear, LetterLinear, LockPasswordLinear, UserCircleLinear } from "solar-icon-set";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuthForm, type AuthMode } from "@/hooks/useAuthForm";

const SUBMIT_LABEL: Record<AuthMode, string> = { signin: "Sign in", signup: "Create account", reset: "Send reset link" };

type Form = ReturnType<typeof useAuthForm>;

function FormMessage({ error, notice }: { error: string | null; notice: string | null }) {
  if (error) {
    return (
      <p role="alert" className="flex items-start gap-2 rounded-xl bg-destructive/10 px-3 py-2.5 text-sm text-destructive">
        <DangerCircleLinear size={18} className="mt-px shrink-0" />
        {error}
      </p>
    );
  }
  if (!notice) return null;
  return (
    <p role="status" className="flex items-start gap-2 rounded-xl bg-sage-subtle px-3 py-2.5 text-sm text-forest">
      <CheckCircleLinear size={18} className="mt-px shrink-0" />
      {notice}
    </p>
  );
}

function PasswordField({ form }: { form: Form }) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <Label htmlFor="password">Password</Label>
        {form.mode === "signin" && (
          <Button type="button" variant="link" size="bare" className="text-xs" onClick={() => form.changeMode("reset")}>
            Forgot password?
          </Button>
        )}
      </div>
      <div className="relative">
        <LockPasswordLinear size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <Input
          id="password"
          type="password"
          autoComplete={form.mode === "signup" ? "new-password" : "current-password"}
          placeholder={form.mode === "signup" ? "At least 6 characters" : "••••••••"}
          className="pl-11"
          value={form.password}
          onChange={(e) => form.setPassword(e.target.value)}
          aria-invalid={Boolean(form.error)}
        />
      </div>
    </div>
  );
}

/** Google, or email + password: sign in, create an account, or reset a password. */
export function LoginForm() {
  const form = useAuthForm();
  const busy = form.pending !== null;

  return (
    <div className="space-y-6">
      {form.mode !== "reset" && (
        <Tabs value={form.mode} onValueChange={(value) => form.changeMode(value as AuthMode)}>
          <TabsList className="w-full">
            <TabsTrigger value="signin" className="flex-1">
              Sign in
            </TabsTrigger>
            <TabsTrigger value="signup" className="flex-1">
              Create account
            </TabsTrigger>
          </TabsList>
        </Tabs>
      )}

      {form.mode !== "reset" && (
        <>
          <Button type="button" variant="outline" size="lg" className="w-full" onClick={form.signInWithGoogle} loading={form.pending === "google"} disabled={busy}>
            {form.pending !== "google" && <UserCircleLinear size={20} />}
            Continue with Google
          </Button>
          <div className="flex items-center gap-3 text-xs font-medium uppercase tracking-wider text-muted-foreground">
            <span className="h-px flex-1 bg-border" />
            or with email
            <span className="h-px flex-1 bg-border" />
          </div>
        </>
      )}

      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          form.submit();
        }}
        noValidate
      >
        {form.mode === "reset" && (
          <p className="text-sm text-muted-foreground">Enter the email you signed up with and we&apos;ll send you a link to choose a new password.</p>
        )}
        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <div className="relative">
            <LetterLinear size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              className="pl-11"
              value={form.email}
              onChange={(e) => form.setEmail(e.target.value)}
              aria-invalid={Boolean(form.error)}
            />
          </div>
        </div>
        {form.mode !== "reset" && <PasswordField form={form} />}
        <FormMessage error={form.error} notice={form.notice} />
        <Button type="submit" size="lg" className="w-full" loading={form.pending === "email"} disabled={busy}>
          {SUBMIT_LABEL[form.mode]}
        </Button>
        {form.mode === "reset" && (
          <Button type="button" variant="ghost" className="w-full" onClick={() => form.changeMode("signin")}>
            Back to sign in
          </Button>
        )}
      </form>
    </div>
  );
}
