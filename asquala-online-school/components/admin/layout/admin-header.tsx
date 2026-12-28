"use client";

import React, { useState, useRef, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { useAdminUiStore } from "@/stores/admin-ui-store";
import { NotificationBell } from "@/components/shared/notification-bell";
import {
  Menu,
  ShieldCheck,
  Clock,
  ChevronDown,
  LogOut,
  GraduationCap,
  BookOpen,
  ExternalLink,
} from "lucide-react";

export function AdminHeader() {
  const router = useRouter();
  const { data: session } = authClient.useSession();
  const { setMobileNavOpen, activeAuditor, auditCounts } = useAdminUiStore();
  const displayName = session?.user?.name || activeAuditor.name;
  const displayEmail = session?.user?.email || activeAuditor.email;
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);

  const profileRef = useRef<HTMLDivElement>(null);

  const totalPending =
    auditCounts.pendingAccreditations + auditCounts.pendingCourseReviews;

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        profileRef.current &&
        !profileRef.current.contains(event.target as Node)
      ) {
        setIsProfileMenuOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <header className="sticky top-0 z-30 w-full bg-card/90 backdrop-blur-md border-b border-border h-16 flex items-center px-4 sm:px-6 lg:px-8 justify-between gap-4">
      {/* Left: Mobile Trigger & Governance Identity */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={() => setMobileNavOpen(true)}
          className="lg:hidden p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary cursor-pointer"
          aria-label="Open governance menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        {/* Mobile Logo */}
        <Link
          href="/admin/dashboard"
          className="lg:hidden shrink-0 flex items-center"
          title="Asquala Governance"
        >
          <Image
            src="/images/logo.png"
            alt="Asquala Logo"
            width={32}
            height={32}
            className="w-8 h-8 object-contain"
            priority
          />
        </Link>

        {/* Board Title & Live Status */}
        <div className="hidden sm:flex flex-col min-w-0">
          <div className="flex items-center gap-2">
            <span className="font-bold text-sm tracking-tight text-foreground truncate">
              Academic Governance & Quality Board
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse" />
              BOARD ACTIVE
            </span>
          </div>
          <span className="text-[11px] text-muted-foreground font-medium truncate">
            Asquala National Higher Education & Marketplace Control Plane
          </span>
        </div>
      </div>

      {/* Right: Actions, Backlog Pill, Notifications & Auditor Profile */}
      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        {/* Pending Backlog Pill */}
        <Link
          href="/admin/accreditation"
          className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100/80 border border-amber-200 text-xs transition-colors"
          title="View Pending Reviews"
        >
          <Clock className="w-3.5 h-3.5 text-amber-700" />
          <span className="text-amber-900 font-semibold">
            {totalPending} Audits In Queue
          </span>
          <span className="text-[10px] text-amber-800 bg-amber-200/60 px-1.5 py-0.5 rounded font-bold">
            Needs Action
          </span>
        </Link>

        {/* Real Notifications Bell */}
        <NotificationBell title="Governance Notifications" />

        <div className="h-6 w-[1px] bg-border mx-0.5 hidden sm:block" />

        {/* Auditor Profile Chip & Dropdown */}
        <div className="relative" ref={profileRef}>
          <button
            type="button"
            onClick={() => setIsProfileMenuOpen(!isProfileMenuOpen)}
            className="flex items-center gap-2.5 p-1.5 sm:px-3 sm:py-1.5 rounded-xl hover:bg-secondary border border-transparent hover:border-border transition-all cursor-pointer"
            aria-expanded={isProfileMenuOpen}
            aria-label="Admin auditor menu"
          >
            <div className="relative">
              <div className="w-8 h-8 rounded-full bg-emerald-100 border border-emerald-300 flex items-center justify-center font-bold text-xs text-emerald-900">
                AT
              </div>
              <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-emerald-600 ring-2 ring-card flex items-center justify-center">
                <ShieldCheck className="w-2 h-2 text-white" />
              </div>
            </div>

            <div className="hidden lg:flex flex-col text-left">
              <span className="text-xs font-bold text-foreground leading-none">
                {displayName}
              </span>
              <span className="text-[10px] text-primary font-medium mt-1">
                Administrator
              </span>
            </div>

            <ChevronDown className="w-3.5 h-3.5 text-muted-foreground hidden sm:block" />
          </button>

          {isProfileMenuOpen && (
            <div className="absolute right-0 mt-2 w-64 bg-card border border-border rounded-2xl shadow-xl p-2 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
              {/* Profile Details Header */}
              <div className="p-2.5 rounded-xl bg-secondary/50 border border-border/60 mb-2">
                <p className="text-xs font-bold text-foreground">
                  {displayName}
                </p>
                <p className="text-[11px] text-muted-foreground truncate">
                  {displayEmail}
                </p>
                <div className="mt-2 flex items-center gap-1.5">
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
                    Board Chair
                  </span>
                  <span className="text-[10px] font-medium text-emerald-700 flex items-center gap-1">
                    <ShieldCheck className="w-3 h-3" />
                    2FA Verified
                  </span>
                </div>
              </div>

              {/* Cross-navigation links */}
              <div className="space-y-1">
                <Link
                  href="/instructor/dashboard"
                  onClick={() => setIsProfileMenuOpen(false)}
                  className="flex items-center justify-between px-2.5 py-2 rounded-xl text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
                >
                  <div className="flex items-center gap-2">
                    <GraduationCap className="w-4 h-4 text-emerald-700" />
                    <span>Teacher Studio</span>
                  </div>
                  <ExternalLink className="w-3.5 h-3.5 text-muted-foreground" />
                </Link>

                <Link
                  href="/student/dashboard"
                  onClick={() => setIsProfileMenuOpen(false)}
                  className="flex items-center justify-between px-2.5 py-2 rounded-xl text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
                >
                  <div className="flex items-center gap-2">
                    <BookOpen className="w-4 h-4 text-emerald-700" />
                    <span>Student Marketplace</span>
                  </div>
                  <ExternalLink className="w-3.5 h-3.5 text-muted-foreground" />
                </Link>

                <div className="h-[1px] bg-border my-1" />

                {/* Sign Out */}
                <button
                  type="button"
                  onClick={async () => {
                    setIsProfileMenuOpen(false);
                    await authClient.signOut();
                    router.push("/admin/login");
                    router.refresh();
                  }}
                  className="w-full flex items-center gap-2 px-2.5 py-2 rounded-xl text-xs font-semibold text-rose-700 hover:text-rose-800 hover:bg-rose-50 transition-colors cursor-pointer"
                >
                  <LogOut className="w-4 h-4 text-rose-600" />
                  <span>Sign Out of Governance</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
