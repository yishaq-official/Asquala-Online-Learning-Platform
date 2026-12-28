import * as React from "react";
import { requireSession } from "@/modules/auth/guards";
import { getStudentCatalogCourses } from "@/modules/queries/student";
import { StudentExploreClient } from "@/components/student/explore/student-explore-client";

export default async function StudentExplorePage() {
  const session = await requireSession("/login");
  const courses = await getStudentCatalogCourses(session.user.id);

  return (
    <React.Suspense
      fallback={
        <div className="py-12 text-center text-sm text-muted-foreground">
          Loading courses...
        </div>
      }
    >
      <StudentExploreClient courses={courses} />
    </React.Suspense>
  );
}
