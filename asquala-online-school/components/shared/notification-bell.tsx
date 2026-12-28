"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  Award,
  Bell,
  CheckCheck,
  Info,
  Megaphone,
  MessageSquare,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { isSafeRedirect } from "@/modules/auth/redirects";
import {
  listMyNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  type NotificationItem,
} from "@/modules/notifications/actions";

function formatRelativeTime(iso: string): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (diffSec < 60) return "Just now";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay}d ago`;
  return new Date(iso).toLocaleDateString();
}

function NotificationIcon({ type }: { type: string }) {
  switch (type) {
    case "certificate_approved":
    case "certificate_request":
    case "course_completed":
      return <Award className="w-3.5 h-3.5 text-emerald-700" />;
    case "certificate_rejected":
      return <XCircle className="w-3.5 h-3.5 text-rose-600" />;
    case "qa":
      return <MessageSquare className="w-3.5 h-3.5 text-primary" />;
    case "announcement":
      return <Megaphone className="w-3.5 h-3.5 text-amber-700" />;
    case "admin":
      return <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" />;
    default:
      return <Info className="w-3.5 h-3.5 text-muted-foreground" />;
  }
}

export function NotificationBell({
  title = "Notifications",
}: {
  title?: string;
}) {
  const router = useRouter();
  const [isOpen, setIsOpen] = React.useState(false);
  const [items, setItems] = React.useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = React.useState(0);
  const [isLoading, setIsLoading] = React.useState(false);
  const [hasLoaded, setHasLoaded] = React.useState(false);
  const containerRef = React.useRef<HTMLDivElement>(null);

  const loadNotifications = React.useCallback(async () => {
    try {
      const data = await listMyNotifications(20);
      setItems(data.items);
      setUnreadCount(data.unreadCount);
      setHasLoaded(true);
    } catch {
      // Ignore transient network/session errors in header polling
    }
  }, []);

  React.useEffect(() => {
    let cancelled = false;
    const fetchInitial = async () => {
      try {
        const data = await listMyNotifications(20);
        if (!cancelled) {
          setItems(data.items);
          setUnreadCount(data.unreadCount);
          setHasLoaded(true);
        }
      } catch {
        // Ignore transient network/session errors in header polling
      }
    };
    void fetchInitial();
    const interval = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        void fetchInitial();
      }
    }, 60000);
    return () => {
      cancelled = true;
      window.clearInterval(interval);
    };
  }, []);

  React.useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleToggle = async () => {
    const next = !isOpen;
    setIsOpen(next);
    if (next) {
      setIsLoading(!hasLoaded);
      await loadNotifications();
      setIsLoading(false);
    }
  };

  const handleItemClick = async (item: NotificationItem) => {
    if (!item.isRead) {
      setItems((prev) =>
        prev.map((n) => (n.id === item.id ? { ...n, isRead: true } : n))
      );
      setUnreadCount((c) => Math.max(0, c - 1));
      void markNotificationRead(item.id);
    }
    setIsOpen(false);
    if (item.href && isSafeRedirect(item.href)) {
      router.push(item.href);
    }
  };

  const handleMarkAllRead = async () => {
    setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setUnreadCount(0);
    await markAllNotificationsRead();
  };

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={handleToggle}
        className="p-2 rounded-xl text-muted-foreground hover:text-foreground hover:bg-secondary border border-transparent hover:border-border transition-colors cursor-pointer relative focus:outline-hidden focus:ring-2 focus:ring-ring"
        title={
          unreadCount > 0
            ? `${title} (${unreadCount} unread)`
            : title
        }
        aria-label={title}
        aria-expanded={isOpen}
      >
        <Bell className="w-4 h-4" />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 min-w-4 h-4 px-1 rounded-full bg-primary text-primary-foreground text-[9px] font-bold flex items-center justify-center ring-2 ring-card">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-card border border-border rounded-2xl shadow-xl p-3 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
          <div className="flex items-center justify-between pb-2.5 border-b border-border px-1">
            <span className="text-xs font-bold text-foreground">{title}</span>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={handleMarkAllRead}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary hover:underline cursor-pointer"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                <span>Mark all read</span>
              </button>
            )}
          </div>

          <div className="py-2 space-y-1.5 max-h-80 overflow-y-auto">
            {isLoading ? (
              <p className="text-xs text-muted-foreground text-center py-6">
                Loading notifications...
              </p>
            ) : items.length === 0 ? (
              <div className="text-center py-8 space-y-1.5">
                <Bell className="w-6 h-6 text-muted-foreground/60 mx-auto" />
                <p className="text-xs font-semibold text-foreground">
                  You&apos;re all caught up
                </p>
                <p className="text-[11px] text-muted-foreground">
                  Updates about courses, quizzes, and certificates appear here.
                </p>
              </div>
            ) : (
              items.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleItemClick(item)}
                  className={`w-full text-left p-2.5 rounded-xl border transition-colors cursor-pointer ${
                    item.isRead
                      ? "bg-card border-transparent hover:bg-secondary/50"
                      : "bg-primary-light/40 border-primary-border/60 hover:bg-primary-light/70"
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    <div className="w-7 h-7 rounded-lg bg-secondary flex items-center justify-center shrink-0 mt-0.5">
                      <NotificationIcon type={item.type} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-semibold text-foreground leading-snug truncate">
                          {item.title}
                        </p>
                        {!item.isRead && (
                          <span className="w-1.5 h-1.5 rounded-full bg-primary shrink-0" />
                        )}
                      </div>
                      <p className="text-[11px] text-muted-foreground mt-0.5 line-clamp-2">
                        {item.body}
                      </p>
                      <span className="text-[10px] text-muted-foreground font-medium mt-1 inline-block">
                        {formatRelativeTime(item.createdAt)}
                      </span>
                    </div>
                  </div>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
