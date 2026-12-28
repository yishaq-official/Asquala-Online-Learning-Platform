"use client";

import * as React from "react";
import { Flame } from "lucide-react";

interface StreakBadgeProps {
  days?: number;
  className?: string;
}

export function StreakBadge({ days = 0, className = "" }: StreakBadgeProps) {
  const isActive = days > 0;
  const label = days === 1 ? "1 Day" : `${days} Days`;

  return (
    <div
      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border shadow-2xs transition-colors cursor-default ${
        isActive
          ? "bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100/70"
          : "bg-secondary text-muted-foreground border-border"
      } ${className}`}
      title={
        isActive
          ? `${days}-day learning streak! Keep studying daily to maintain momentum.`
          : "Complete a lesson today to start your learning streak."
      }
    >
      <Flame
        className={`w-3.5 h-3.5 ${
          isActive
            ? "text-amber-500 fill-amber-500 animate-pulse"
            : "text-muted-foreground"
        }`}
      />
      <span>{label}</span>
    </div>
  );
}
