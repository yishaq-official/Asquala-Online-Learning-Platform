import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default function PrivacyPage() {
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
            Privacy Policy
          </h1>
          <p className="text-xs text-muted-foreground">
            Portfolio Demonstration Notice
          </p>
        </div>
        <div className="space-y-4 text-sm text-foreground/85 leading-relaxed">
          <p>
            Asquala Online Learning Platform is a portfolio demonstration application. Account information (name, email, hashed password, and learning progress) is stored solely to power authentication, enrollment tracking, and course completion features inside this demo.
          </p>
          <p>
            Do not submit real government IDs, sensitive academic records, or live payment credentials. Course payments and instructor payouts are simulated for demonstration purposes only.
          </p>
          <p>
            Course video lessons embed publicly hosted YouTube videos via privacy-enhanced mode (<code>youtube-nocookie.com</code>).
          </p>
        </div>
      </div>
    </div>
  );
}
