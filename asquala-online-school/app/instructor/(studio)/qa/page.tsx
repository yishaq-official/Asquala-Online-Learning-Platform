import React from "react";
import { requireRole } from "@/modules/auth/guards";
import { getInstructorQaThreads } from "@/modules/queries/instructor";
import { MessageSquare, CheckCircle2 } from "lucide-react";

export default async function InstructorQaPage() {
  const session = await requireRole(["instructor", "admin"], "/instructor/login");
  const threads = await getInstructorQaThreads(session.user.id);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
          Q&amp;A Discussions
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Student questions across your course lessons.
        </p>
      </div>

      {threads.length === 0 ? (
        <div className="bg-card border border-border rounded-3xl p-10 text-center space-y-2">
          <MessageSquare className="w-10 h-10 text-primary mx-auto" />
          <h2 className="text-base font-bold text-foreground">No questions yet</h2>
          <p className="text-xs text-muted-foreground">
            Questions posted by enrolled students will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {threads.map((t) => (
            <div key={t.id} className="bg-card border border-border rounded-2xl p-6 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold text-foreground">{t.title}</h2>
                  <p className="text-xs text-muted-foreground">
                    {t.authorName} • {t.courseTitle} / {t.lessonTitle} • {t.createdAt}
                  </p>
                </div>
                {t.isResolved && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-semibold">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Resolved
                  </span>
                )}
              </div>
              <p className="text-sm text-foreground/85">{t.body}</p>
              {t.replies.length > 0 && (
                <div className="border-t border-border pt-3 space-y-2">
                  {t.replies.map((r) => (
                    <div key={r.id} className="p-3 rounded-xl bg-secondary/40 text-xs space-y-1">
                      <span className="font-semibold text-foreground">{r.authorName}</span>{" "}
                      <span className="text-muted-foreground">• {r.createdAt}</span>
                      <p className="text-foreground/85">{r.body}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
