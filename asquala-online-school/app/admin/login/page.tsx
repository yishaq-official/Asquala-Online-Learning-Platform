"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ShieldAlert,
  ShieldCheck,
  Lock,
  Mail,
  Eye,
  EyeOff,
  ArrowRight,
  GraduationCap,
  BookOpen,
  Building2,
  CheckCircle2,
} from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { getDashboardForRole } from "@/modules/auth/redirects";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function AdminLoginPage() {
  const router = useRouter();
  const { data: session } = authClient.useSession();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  const isWrongRoleSignedIn =
    Boolean(session?.user) && session?.user?.role !== "admin";

  React.useEffect(() => {
    if (session?.user?.role === "admin") {
      router.replace("/admin/dashboard");
    }
  }, [session, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!email.trim() || !password) {
      setError("Please provide your institutional email and password.");
      return;
    }

    setIsLoading(true);

    try {
      const { data, error: signInError } = await authClient.signIn.email({
        email: email.trim().toLowerCase(),
        password,
      });

      if (signInError) {
        setError(
          signInError.status && signInError.status >= 500
            ? "Unable to sign in right now. Please try again shortly."
            : signInError.message || "Invalid email or password."
        );
        setIsLoading(false);
        return;
      }

      const role = data?.user?.role;
      if (role !== "admin") {
        await authClient.signOut();
        setError(
          "Access denied. This account does not have administrator privileges."
        );
        setIsLoading(false);
        return;
      }

      setIsSuccess(true);
      router.push("/admin/dashboard");
      router.refresh();
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Unable to complete sign-in."
      );
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between p-4 sm:p-6 lg:p-8">
      {/* Top Header info */}
      <div className="w-full max-w-5xl mx-auto flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Image
            src="/images/logo.png"
            alt="Asquala Logo"
            width={36}
            height={36}
            className="w-9 h-9 object-contain"
            priority
          />
          <div>
            <span className="font-bold text-sm tracking-tight text-foreground block leading-tight">
              Asquala Higher Education
            </span>
            <span className="text-[10px] font-bold tracking-wider text-emerald-800 uppercase">
              Academic Governance Portal
            </span>
          </div>
        </div>

        <div className="hidden sm:flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-900">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" />
          <span>Admin Portal</span>
        </div>
      </div>

      {/* Main Container */}
      <div className="w-full max-w-md mx-auto my-8">
        <div className="bg-card border border-border shadow-xl rounded-3xl p-6 sm:p-8">
          <div className="text-center space-y-2 mb-6">
            <div className="inline-flex p-3 rounded-2xl bg-emerald-50 border border-emerald-100 mb-2">
              <Building2 className="w-8 h-8 text-emerald-700" />
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              Institutional Sign-In
            </h1>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Curriculum Review Board, Quality Accreditation &amp; Treasury Settlement Console
            </p>
          </div>

          <div className="mb-6 p-3 rounded-2xl bg-amber-50/90 border border-amber-200/90 flex items-start gap-3">
            <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <div className="text-[11px] text-amber-950 leading-relaxed">
              <span className="font-bold block text-amber-950">Authorized Access Only</span>
              Sign in with your administrator account to continue.
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {isWrongRoleSignedIn && session?.user && (
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-950 space-y-1">
                <p>
                  Signed in as <strong>{session.user.email}</strong> (
                  {session.user.role}). Sign in with an administrator account to
                  continue.
                </p>
                <Link
                  href={getDashboardForRole(session.user.role)}
                  className="inline-block font-semibold text-primary hover:underline"
                >
                  Go to your dashboard →
                </Link>
              </div>
            )}

            {error && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 font-medium">
                {error}
              </div>
            )}

            {isSuccess && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 font-semibold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                <span>Credentials verified. Loading Governance Console...</span>
              </div>
            )}

            <div className="space-y-1.5">
              <label
                htmlFor="admin-email"
                className="text-xs font-bold text-foreground block"
              >
                Institutional Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-muted-foreground absolute left-3.5 top-3" />
                <Input
                  id="admin-email"
                  name="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@asquala.com"
                  className="pl-10 text-xs"
                  autoComplete="email"
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="admin-password"
                className="text-xs font-bold text-foreground block"
              >
                Administrative Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-muted-foreground absolute left-3.5 top-3" />
                <Input
                  id="admin-password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••••••"
                  className="pl-10 pr-10 text-xs"
                  autoComplete="current-password"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-2.5 p-0.5 text-muted-foreground hover:text-foreground cursor-pointer"
                  tabIndex={-1}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            <Button
              type="submit"
              variant="primary"
              size="md"
              className="w-full font-bold text-xs gap-2 py-3 shadow-md whitespace-nowrap inline-flex items-center justify-center"
              isLoading={isLoading}
            >
              <span>Authenticate &amp; Enter Console</span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </Button>
          </form>

          <div className="mt-6 pt-6 border-t border-border">
            <p className="text-[11px] text-center text-muted-foreground mb-3 font-medium">
              Looking for instructor or student portals?
            </p>
            <div className="grid grid-cols-2 gap-2">
              <Link
                href="/instructor/login"
                className="flex items-center justify-center gap-1.5 p-2 rounded-xl border border-border text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
              >
                <GraduationCap className="w-3.5 h-3.5 text-emerald-700" />
                <span>Teacher Studio</span>
              </Link>
              <Link
                href="/login"
                className="flex items-center justify-center gap-1.5 p-2 rounded-xl border border-border text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
              >
                <BookOpen className="w-3.5 h-3.5 text-emerald-700" />
                <span>Student Portal</span>
              </Link>
            </div>
          </div>
        </div>
      </div>

      <div className="w-full max-w-md mx-auto text-center space-y-1">
        <p className="text-[11px] font-medium text-muted-foreground">
          Asquala Online Learning • Administration
        </p>
      </div>
    </div>
  );
}
