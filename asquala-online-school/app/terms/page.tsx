import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-background py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto bg-card border border-border rounded-3xl p-6 sm:p-10 space-y-6">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Asquala</span>
        </Link>
        <div className="space-y-2 border-b border-border pb-4">
          <h1 className="text-2xl sm:text-3xl font-bold text-foreground">
            Terms of Service
          </h1>
          <p className="text-xs text-muted-foreground">
            Portfolio Demonstration Notice
          </p>
        </div>
        <div className="space-y-4 text-sm text-foreground/85 leading-relaxed">
          <p>
            This application is provided for educational and portfolio demonstration purposes. No real financial transactions, bank transfers, or commercial accreditations are issued through this site.
          </p>
          <p>
            Embedded course videos remain the property of their respective creators on YouTube and are displayed solely for demonstration using official YouTube embed players.
          </p>
          <p>
            Accounts created on this platform may be reset or removed periodically during maintenance.
          </p>
        </div>
      </div>
    </div>
  );
}
