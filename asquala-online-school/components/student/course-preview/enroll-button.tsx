"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { enrollInCourse } from "@/modules/learning/actions";
import { CheckCircle2, ArrowRight } from "lucide-react";

export function EnrollButton({
  courseId,
  courseSlug,
  isEnrolled,
  priceLabel,
}: {
  courseId: string;
  courseSlug: string;
  isEnrolled: boolean;
  priceLabel: string;
}) {
  const router = useRouter();
  const [isLoading, setIsLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  if (isEnrolled) {
    return (
      <Button
        type="button"
        variant="primary"
        size="md"
        className="w-full gap-2"
        onClick={() => router.push(`/student/courses/${courseSlug}`)}
      >
        <CheckCircle2 className="w-4 h-4" />
        <span>Go to Course</span>
      </Button>
    );
  }

  const handleEnroll = async () => {
    setError(null);
    setIsLoading(true);
    try {
      await enrollInCourse(courseId);
      router.push(`/student/courses/${courseSlug}`);
      router.refresh();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Unable to enroll.");
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-2">
      <Button
        type="button"
        variant="primary"
        size="md"
        isLoading={isLoading}
        onClick={handleEnroll}
        className="w-full gap-2"
      >
        <span>
          {priceLabel === "Free" ? "Enroll for Free" : `Enroll (${priceLabel} Demo)`}
        </span>
        <ArrowRight className="w-4 h-4" />
      </Button>
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}
