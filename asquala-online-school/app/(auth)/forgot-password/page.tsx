"use client";

import * as React from "react";
import Link from "next/link";
import { authClient } from "@/lib/auth-client";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";

export default function ForgotPasswordPage() {
  const [email, setEmail] = React.useState("");
  const [isLoading, setIsLoading] = React.useState(false);
  const [submitted, setSubmitted] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      const redirectTo = `${window.location.origin}/reset-password`;
      await authClient.requestPasswordReset({
        email: email.trim().toLowerCase(),
        redirectTo,
      });
      setSubmitted(true);
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Unable to send reset link."
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col">
      <div className="text-center mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          Reset Password
        </h1>
        <p className="text-xs text-muted-foreground mt-1">
          Enter your email address and we will generate a password reset link.
        </p>
      </div>

      {submitted ? (
        <div className="p-4 rounded-xl bg-primary-light border border-primary-border text-xs text-primary space-y-2">
          <p className="font-semibold">Reset link requested</p>
          <p className="text-foreground/80">
            If an account exists for <strong>{email}</strong>, a reset link has been logged to the server console (portfolio dev mode).
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {error && (
            <div className="p-3 rounded-lg border border-destructive/20 bg-destructive/10 text-destructive text-xs font-medium">
              {error}
            </div>
          )}

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="email" required>
              Email Address
            </Label>
            <Input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              autoComplete="email"
              required
            />
          </div>

          <Button type="submit" variant="primary" isLoading={isLoading} className="w-full">
            Send Reset Link
          </Button>
        </form>
      )}

      <div className="mt-6 text-center text-xs text-muted-foreground border-t border-border pt-4">
        Remember your password?{" "}
        <Link href="/login" className="font-semibold text-primary hover:underline">
          Back to Sign In
        </Link>
      </div>
    </div>
  );
}
