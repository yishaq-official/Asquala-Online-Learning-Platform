"use client";

import React from "react";
import { InstructorSidebar } from "@/components/instructor/layout/instructor-sidebar";
import { InstructorHeader } from "@/components/instructor/layout/instructor-header";
import { InstructorMobileNav } from "@/components/instructor/layout/instructor-mobile-nav";

export function InstructorShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-background flex flex-row">
      <InstructorSidebar />
      <div className="flex-1 flex flex-col min-w-0">
        <InstructorHeader />
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto w-full">
          {children}
        </main>
      </div>
      <InstructorMobileNav />
    </div>
  );
}
