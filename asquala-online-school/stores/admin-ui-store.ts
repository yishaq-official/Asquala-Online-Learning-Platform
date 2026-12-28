"use client";

import { create } from "zustand";
import type { AdminAuditor, AdminAuditCounts } from "@/types/admin";

const EMPTY_AUDITOR: AdminAuditor = {
  id: "",
  name: "Administrator",
  email: "",
  role: "super_admin",
  roleTitle: "Administrator",
  department: "Administration",
  twoFactorEnabled: false,
  lastActive: "Now",
};

interface AdminUiState {
  isSidebarCollapsed: boolean;
  isMobileNavOpen: boolean;
  activeAuditor: AdminAuditor;
  auditCounts: AdminAuditCounts;
  toggleSidebar: () => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  setMobileNavOpen: (open: boolean) => void;
  setActiveAuditor: (auditor: AdminAuditor) => void;
  updateAuditCounts: (counts: Partial<AdminAuditCounts>) => void;
}

export const useAdminUiStore = create<AdminUiState>((set) => ({
  isSidebarCollapsed: false,
  isMobileNavOpen: false,
  activeAuditor: EMPTY_AUDITOR,
  auditCounts: {
    pendingAccreditations: 0,
    pendingCourseReviews: 0,
    pendingPayoutSettlements: 0,
    flaggedDisputes: 0,
  },
  toggleSidebar: () =>
    set((state) => ({ isSidebarCollapsed: !state.isSidebarCollapsed })),
  setSidebarCollapsed: (collapsed: boolean) =>
    set({ isSidebarCollapsed: collapsed }),
  setMobileNavOpen: (open: boolean) => set({ isMobileNavOpen: open }),
  setActiveAuditor: (auditor: AdminAuditor) => set({ activeAuditor: auditor }),
  updateAuditCounts: (counts) =>
    set((state) => ({
      auditCounts: { ...state.auditCounts, ...counts },
    })),
}));
