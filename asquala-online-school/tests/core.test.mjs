import test from "node:test";
import assert from "node:assert/strict";
import {
  extractYouTubeVideoId,
  getYouTubeEmbedUrl,
} from "../lib/youtube.ts";
import {
  isSafeRedirect,
  canAccessPathForRole,
  resolvePostLoginRedirect,
  getDashboardForRole,
} from "../modules/auth/redirects.ts";
import {
  computeCertificateGrade,
  gradeQuiz,
  stripQuizAnswers,
} from "../modules/assessments/scoring.ts";

test("extractYouTubeVideoId accepts valid YouTube formats and rejects unsafe URLs", () => {
  assert.equal(
    extractYouTubeVideoId("https://www.youtube.com/watch?v=SqcY0GlETPk"),
    "SqcY0GlETPk"
  );
  assert.equal(
    extractYouTubeVideoId("https://youtu.be/wm5gMKuwSYk?t=30"),
    "wm5gMKuwSYk"
  );
  assert.equal(
    extractYouTubeVideoId("https://www.youtube-nocookie.com/embed/qw--VYLpxG4"),
    "qw--VYLpxG4"
  );
  assert.equal(
    extractYouTubeVideoId("https://www.youtube.com/shorts/d56mG7DezGs"),
    "d56mG7DezGs"
  );
  assert.equal(extractYouTubeVideoId("SqcY0GlETPk"), "SqcY0GlETPk");

  // Reject unsafe schemes, foreign domains, and malformed IDs
  assert.equal(extractYouTubeVideoId("javascript:alert(1)"), null);
  assert.equal(
    extractYouTubeVideoId("https://evil.example/watch?v=SqcY0GlETPk"),
    null
  );
  assert.equal(extractYouTubeVideoId("not-a-valid-id"), null);
  assert.equal(extractYouTubeVideoId(""), null);
});

test("getYouTubeEmbedUrl uses privacy-enhanced youtube-nocookie domain", () => {
  assert.equal(
    getYouTubeEmbedUrl("SqcY0GlETPk"),
    "https://www.youtube-nocookie.com/embed/SqcY0GlETPk?rel=0&modestbranding=1"
  );
  assert.throws(() => getYouTubeEmbedUrl("bad"));
});

test("isSafeRedirect blocks open redirects", () => {
  assert.equal(isSafeRedirect("/student/dashboard"), true);
  assert.equal(isSafeRedirect("/admin/courses?status=pending"), true);
  assert.equal(isSafeRedirect("https://evil.example"), false);
  assert.equal(isSafeRedirect("//evil.example"), false);
  assert.equal(isSafeRedirect("/\\evil.example"), false);
  assert.equal(isSafeRedirect("javascript:alert(1)"), false);
  assert.equal(isSafeRedirect(null), false);
});

test("canAccessPathForRole enforces strict portal boundaries", () => {
  assert.equal(canAccessPathForRole("/admin/dashboard", "admin"), true);
  assert.equal(canAccessPathForRole("/admin/dashboard", "instructor"), false);
  assert.equal(canAccessPathForRole("/admin/dashboard", "student"), false);

  assert.equal(canAccessPathForRole("/instructor/dashboard", "instructor"), true);
  assert.equal(canAccessPathForRole("/instructor/dashboard", "student"), false);
  assert.equal(canAccessPathForRole("/instructor/dashboard", "admin"), false);

  assert.equal(canAccessPathForRole("/instructor/apply", "student"), true);
  assert.equal(canAccessPathForRole("/instructor/application-status", "student"), true);
  assert.equal(canAccessPathForRole("/student/dashboard", "student"), true);
});

test("resolvePostLoginRedirect honors safe role-allowed paths and falls back by role", () => {
  assert.equal(
    resolvePostLoginRedirect("https://evil.example", "student"),
    "/student/dashboard"
  );
  assert.equal(
    resolvePostLoginRedirect("/admin/dashboard", "student"),
    "/student/dashboard"
  );
  assert.equal(
    resolvePostLoginRedirect("/instructor/dashboard", "student"),
    "/student/dashboard"
  );
  assert.equal(
    resolvePostLoginRedirect("/admin/users", "instructor"),
    "/instructor/dashboard"
  );
  assert.equal(
    resolvePostLoginRedirect("/", "admin"),
    "/admin/dashboard"
  );
  assert.equal(
    resolvePostLoginRedirect("/instructor/courses", "instructor"),
    "/instructor/courses"
  );
  assert.equal(getDashboardForRole("admin"), "/admin/dashboard");
  assert.equal(getDashboardForRole("instructor"), "/instructor/dashboard");
  assert.equal(getDashboardForRole("student"), "/student/dashboard");
});

test("gradeQuiz computes deterministic server-side scores", () => {
  const questions = [
    { id: "q1", correctOptionId: "a" },
    { id: "q2", correctOptionId: "b" },
    { id: "q3", correctOptionId: "c" },
    { id: "q4", correctOptionId: "d" },
  ];

  const pass = gradeQuiz(
    questions,
    { q1: "a", q2: "b", q3: "c", q4: "x" },
    70
  );
  assert.deepEqual(pass, {
    totalCount: 4,
    correctCount: 3,
    scorePercent: 75,
    passed: true,
  });

  const fail = gradeQuiz(questions, { q1: "a" }, 70);
  assert.deepEqual(fail, {
    totalCount: 4,
    correctCount: 1,
    scorePercent: 25,
    passed: false,
  });

  assert.deepEqual(gradeQuiz([], {}, 70), {
    totalCount: 0,
    correctCount: 0,
    scorePercent: 0,
    passed: false,
  });
});

test("stripQuizAnswers removes correctOptionId and explanation before client delivery", () => {
  const raw = [
    {
      id: "q1",
      questionText: "2 + 2?",
      options: [
        { id: "a", text: "3" },
        { id: "b", text: "4" },
      ],
      correctOptionId: "b",
      explanation: "Basic arithmetic.",
    },
  ];
  const stripped = stripQuizAnswers(raw);
  assert.equal(stripped.length, 1);
  assert.equal("correctOptionId" in stripped[0], false);
  assert.equal("explanation" in stripped[0], false);
  assert.equal(stripped[0].questionText, "2 + 2?");
  assert.deepEqual(stripped[0].options, raw[0].options);
});

test("computeCertificateGrade derives real grade and distinction from best quiz attempts", () => {
  assert.deepEqual(computeCertificateGrade([], []), {
    gradePercent: 100,
    withDistinction: true,
  });

  // Unattempted quiz counts as 0 instead of fabricating 100%
  assert.deepEqual(computeCertificateGrade(["qz1", "qz2"], []), {
    gradePercent: 0,
    withDistinction: false,
  });

  // Uses best attempt per quiz
  assert.deepEqual(
    computeCertificateGrade(
      ["qz1", "qz2"],
      [
        { quizId: "qz1", scorePercent: 60 },
        { quizId: "qz1", scorePercent: 100 },
        { quizId: "qz2", scorePercent: 80 },
      ]
    ),
    {
      gradePercent: 90,
      withDistinction: true,
    }
  );

  assert.deepEqual(
    computeCertificateGrade(
      ["qz1", "qz2"],
      [
        { quizId: "qz1", scorePercent: 80 },
        { quizId: "qz2", scorePercent: 70 },
      ]
    ),
    {
      gradePercent: 75,
      withDistinction: false,
    }
  );
});
