import Link from "next/link";
import { Compass, Home } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-card border border-border rounded-3xl p-8 text-center space-y-5 shadow-sm">
        <div className="w-14 h-14 rounded-2xl bg-primary-light border border-primary-border text-primary flex items-center justify-center mx-auto">
          <Compass className="w-7 h-7" />
        </div>
        <div className="space-y-1.5">
          <p className="text-xs font-bold uppercase tracking-wider text-primary">
            404 — Page Not Found
          </p>
          <h1 className="text-xl font-bold text-foreground">
            We couldn&apos;t find that page
          </h1>
          <p className="text-sm text-muted-foreground">
            The link may be outdated or the resource may have been moved.
          </p>
        </div>
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary-hover transition-colors"
        >
          <Home className="w-3.5 h-3.5" />
          <span>Return Home</span>
        </Link>
      </div>
    </div>
  );
}
