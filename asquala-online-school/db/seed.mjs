import crypto from "node:crypto";
import { config } from "dotenv";
import postgres from "postgres";
import { generateRandomString, hashPassword } from "better-auth/crypto";

config({ path: ".env" });

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error("DATABASE_URL environment variable is missing.");
}

const adminEmail = (process.env.ADMIN_EMAIL || "yishaq@asquala.com")
  .trim()
  .toLowerCase();
const adminName = (process.env.ADMIN_NAME || "Yishaq").trim();
const adminPassword = process.env.ADMIN_PASSWORD;
const demoPassword = process.env.DEMO_PASSWORD || adminPassword;

if (!adminPassword) {
  throw new Error(
    "ADMIN_PASSWORD environment variable is required. Example: ADMIN_PASSWORD='your-password' npm run db:seed"
  );
}

const isSupabase =
  connectionString.includes("supabase.co") ||
  connectionString.includes("pooler.supabase.com");
const isTransactionPooler =
  connectionString.includes("pooler.supabase.com") &&
  connectionString.includes(":6543");

const sql = postgres(connectionString, {
  max: 1,
  prepare:
    process.env.DB_PREPARE !== undefined
      ? process.env.DB_PREPARE !== "false"
      : !isTransactionPooler,
  ...(isSupabase ? { ssl: "require" } : {}),
});

function computeAuditHash(prevHash, payload) {
  return crypto
    .createHash("sha256")
    .update(`${prevHash}|${JSON.stringify(payload)}`)
    .digest("hex");
}

async function upsertUserWithCredential(tx, { name, email, role, password }) {
  const normalized = email.trim().toLowerCase();
  const existing = await tx`
    SELECT id FROM "user" WHERE lower(email) = ${normalized} LIMIT 1
  `;

  let userId;
  let action;

  if (existing.length > 0) {
    userId = existing[0].id;
    await tx`
      UPDATE "user"
      SET role = ${role}, email_verified = true, status = 'active', updated_at = NOW()
      WHERE id = ${userId}
    `;
    action = "updated";
  } else {
    userId = generateRandomString(32);
    await tx`
      INSERT INTO "user" (id, name, email, email_verified, role, status, created_at, updated_at)
      VALUES (${userId}, ${name}, ${normalized}, true, ${role}, 'active', NOW(), NOW())
    `;
    action = "created";
  }

  const passwordHash = await hashPassword(password);
  const existingAccount = await tx`
    SELECT id FROM account
    WHERE user_id = ${userId} AND provider_id = 'credential'
    LIMIT 1
  `;

  if (existingAccount.length > 0) {
    await tx`
      UPDATE account
      SET password = ${passwordHash}, account_id = ${userId}, updated_at = NOW()
      WHERE id = ${existingAccount[0].id}
    `;
  } else {
    await tx`
      INSERT INTO account (id, account_id, provider_id, user_id, password, created_at, updated_at)
      VALUES (${generateRandomString(32)}, ${userId}, 'credential', ${userId}, ${passwordHash}, NOW(), NOW())
    `;
  }

  return { userId, email: normalized, action };
}

try {
  const summary = await sql.begin(async (tx) => {
    const admin = await upsertUserWithCredential(tx, {
      name: adminName,
      email: adminEmail,
      role: "admin",
      password: adminPassword,
    });

    const instructor = await upsertUserWithCredential(tx, {
      name: "Dr. Dawit Bekele",
      email: "instructor@asquala.com",
      role: "instructor",
      password: demoPassword,
    });

    const student = await upsertUserWithCredential(tx, {
      name: "Mekdes Alemu",
      email: "student@asquala.com",
      role: "student",
      password: demoPassword,
    });

    // Platform settings singleton
    await tx`
      INSERT INTO platform_settings (
        id, instructor_royalty_percent, platform_take_rate_percent,
        minimum_withdrawal_etb, payout_schedule, telebirr_fee_covered_by_platform,
        updated_by, updated_at
      )
      VALUES ('default', 85, 15, 500, 'monthly', true, ${admin.userId}, NOW())
      ON CONFLICT (id) DO NOTHING
    `;

    // Categories
    const categories = [
      {
        id: "cat-web-dev",
        name: "Web Development",
        slug: "web-development",
        description: "Modern full-stack web engineering with React, Next.js, and TypeScript.",
        iconName: "Code2",
        popularTags: ["Next.js", "React", "TypeScript", "Tailwind CSS"],
      },
      {
        id: "cat-backend-db",
        name: "Backend & DB",
        slug: "backend-db",
        description: "Relational modeling, PostgreSQL indexing, APIs, and distributed backends.",
        iconName: "Database",
        popularTags: ["PostgreSQL", "Drizzle ORM", "REST", "Node.js"],
      },
      {
        id: "cat-mobile",
        name: "Mobile Apps",
        slug: "mobile-apps",
        description: "Cross-platform mobile development for iOS and Android.",
        iconName: "Smartphone",
        popularTags: ["Flutter", "React Native", "Dart"],
      },
      {
        id: "cat-ui-ux",
        name: "UI/UX Design",
        slug: "ui-ux-design",
        description: "Design systems, accessibility, and user research workflows.",
        iconName: "Palette",
        popularTags: ["Figma", "Design Systems", "Accessibility"],
      },
      {
        id: "cat-cloud",
        name: "Cloud & DevOps",
        slug: "cloud-devops",
        description: "Docker, CI/CD pipelines, observability, and serverless deployment.",
        iconName: "Cloud",
        popularTags: ["Docker", "Vercel", "GitHub Actions"],
      },
    ];

    for (const c of categories) {
      await tx`
        INSERT INTO categories (id, name, slug, description, icon_name, popular_tags, is_active)
        VALUES (${c.id}, ${c.name}, ${c.slug}, ${c.description}, ${c.iconName}, ${tx.json(c.popularTags)}, true)
        ON CONFLICT (id) DO NOTHING
      `;
    }

    // Student profile
    await tx`
      INSERT INTO student_profiles (user_id, headline, bio, target_skills, weekly_hours_goal)
      VALUES (
        ${student.userId},
        'Software Engineering Student at AAiT',
        'Focused on full-stack TypeScript, PostgreSQL, and clean software architecture.',
        ${tx.json(["Next.js", "TypeScript", "PostgreSQL"])},
        10
      )
      ON CONFLICT (user_id) DO NOTHING
    `;

    // Instructor application (approved demo educator)
    await tx`
      INSERT INTO instructor_applications (
        id, user_id, full_name, phone, headline, bio,
        primary_subject, target_audience, status, review_notes,
        sample_youtube_url, education, experience, certifications,
        submitted_at, reviewed_at, reviewed_by
      )
      VALUES (
        'app-demo-approved',
        ${instructor.userId},
        'Dr. Dawit Bekele',
        '+251911223344',
        'Senior Full-Stack Architect & Lecturer',
        'Over 8 years building production TypeScript and PostgreSQL systems in Addis Ababa.',
        'Web Development',
        'University Students & Junior Engineers',
        'approved',
        'Verified degree credentials and audition lecture quality.',
        'https://www.youtube.com/watch?v=SqcY0GlETPk',
        ${tx.json([
          {
            id: "edu-demo-1",
            degree: "M.Sc. Software Engineering",
            institution: "Addis Ababa Institute of Technology (AAiT)",
            fieldOfStudy: "Distributed Systems",
            graduationYear: 2019,
            isVerified: true,
          },
        ])},
        ${tx.json([
          {
            id: "exp-demo-1",
            role: "Lead Software Architect",
            organization: "EthioTech Labs",
            yearsOfExperience: 6,
            isTeachingRole: false,
            description: "Architected high-traffic education and fintech platforms.",
          },
        ])},
        ${tx.json([])},
        NOW() - INTERVAL '14 days',
        NOW() - INTERVAL '12 days',
        ${admin.userId}
      )
      ON CONFLICT (user_id) DO NOTHING
    `;

    // Published Course 1: Next.js & React Full-Stack
    const course1Id = "crs-nextjs-fullstack";
    await tx`
      INSERT INTO courses (
        id, instructor_id, category_id, title, slug, subtitle, summary, description,
        thumbnail_url, promo_youtube_id, level, language, is_paid, price_etb,
        what_you_will_learn, prerequisites, certificate_available, status, published_at
      )
      VALUES (
        ${course1Id},
        ${instructor.userId},
        'cat-web-dev',
        'Next.js Full-Stack Mastery',
        'nextjs-fullstack-mastery',
        'Build production-ready web apps with App Router, TypeScript, and PostgreSQL',
        'Hands-on course covering React foundations, Server Components, Server Actions, and Drizzle ORM.',
        'Master full-stack web engineering using modern React and Next.js App Router patterns with real relational persistence, authentication, and safe deployment workflows.',
        'https://img.youtube.com/vi/wm5gMKuwSYk/hqdefault.jpg',
        'wm5gMKuwSYk',
        'Intermediate',
        'English',
        false,
        0,
        ${tx.json([
          "Build full-stack features with Server Components and Server Actions",
          "Model relational schemas safely with Drizzle ORM and PostgreSQL",
          "Implement role-based access control and secure session cookies",
        ])},
        ${tx.json(["Basic HTML, CSS, and JavaScript", "Familiarity with Git"])},
        true,
        'published',
        NOW() - INTERVAL '10 days'
      )
      ON CONFLICT (id) DO NOTHING
    `;

    await tx`
      INSERT INTO course_modules (id, course_id, title, sort_order)
      VALUES
        ('mod-nx-1', ${course1Id}, 'Module 1: Modern React & Next.js Foundations', 1),
        ('mod-nx-2', ${course1Id}, 'Module 2: Data, Validation & Assessments', 2)
      ON CONFLICT (id) DO NOTHING
    `;

    await tx`
      INSERT INTO quizzes (id, course_id, title, duration_minutes, passing_score_percent)
      VALUES ('quiz-nx-1', ${course1Id}, 'Next.js Architecture Check', 10, 70)
      ON CONFLICT (id) DO NOTHING
    `;

    await tx`
      INSERT INTO quiz_questions (id, quiz_id, sort_order, question_text, options, correct_option_id, explanation)
      VALUES
        (
          'q-nx-1',
          'quiz-nx-1',
          1,
          'Where should role-based authorization checks ALWAYS be enforced?',
          ${tx.json([
            { id: "a", text: "Only inside React client components" },
            { id: "b", text: "On the server inside layouts, route handlers, and server actions" },
            { id: "c", text: "Inside browser localStorage flags" },
            { id: "d", text: "By hiding navigation links with CSS" },
          ])},
          'b',
          'Client checks only improve UX. Real access control must run server-side for every request and mutation.'
        ),
        (
          'q-nx-2',
          'quiz-nx-1',
          2,
          'Why should reading lessons written in Markdown avoid raw dangerouslySetInnerHTML?',
          ${tx.json([
            { id: "a", text: "It prevents cross-site scripting (XSS) from untrusted markup" },
            { id: "b", text: "HTML cannot display headings" },
            { id: "c", text: "CSS variables stop working inside divs" },
          ])},
          'a',
          'Injecting unsanitized HTML allows arbitrary script execution in users browsers.'
        )
      ON CONFLICT (id) DO NOTHING
    `;

    await tx`
      INSERT INTO lessons (
        id, module_id, title, type, sort_order, duration_minutes, is_preview,
        youtube_url, youtube_video_id, reading_markdown, quiz_id
      )
      VALUES
        (
          'les-nx-1',
          'mod-nx-1',
          'React Foundations Refresher',
          'video',
          1,
          25,
          true,
          'https://www.youtube.com/watch?v=SqcY0GlETPk',
          'SqcY0GlETPk',
          NULL,
          NULL
        ),
        (
          'les-nx-2',
          'mod-nx-1',
          'Next.js App Router Deep Dive',
          'video',
          2,
          35,
          false,
          'https://www.youtube.com/watch?v=wm5gMKuwSYk',
          'wm5gMKuwSYk',
          NULL,
          NULL
        ),
        (
          'les-nx-3',
          'mod-nx-2',
          'Server Actions & Security Checklist',
          'reading',
          1,
          10,
          false,
          NULL,
          NULL,
          ${`## Server Actions Security Checklist\n\nEvery Server Action is a public HTTP endpoint. Always follow these rules:\n\n- **Authenticate first**: Read the session on the server.\n- **Authorize role & ownership**: Never trust a client-supplied user ID or role.\n- **Validate inputs**: Parse all payloads with \`zod\` before touching the database.\n\n\`\`\`ts\nconst session = await requireRole(["instructor", "admin"]);\n\`\`\``},
          NULL
        ),
        (
          'les-nx-4',
          'mod-nx-2',
          'Module 2 Knowledge Check',
          'quiz',
          2,
          10,
          false,
          NULL,
          NULL,
          NULL,
          'quiz-nx-1'
        )
      ON CONFLICT (id) DO NOTHING
    `;

    // Published Course 2: PostgreSQL & TypeScript (demo paid)
    const course2Id = "crs-postgres-mastery";
    await tx`
      INSERT INTO courses (
        id, instructor_id, category_id, title, slug, subtitle, summary, description,
        thumbnail_url, promo_youtube_id, level, language, is_paid, price_etb,
        what_you_will_learn, prerequisites, certificate_available, status, published_at
      )
      VALUES (
        ${course2Id},
        ${instructor.userId},
        'cat-backend-db',
        'PostgreSQL & TypeScript Architecture',
        'postgresql-typescript-architecture',
        'Schema modeling, indexing, transactions, and type-safe queries',
        'Practical relational database engineering from first principles to serverless pooling.',
        'Design normalized PostgreSQL schemas, add targeted indexes, prevent race conditions with transactions, and connect safely from TypeScript applications.',
        'https://img.youtube.com/vi/qw--VYLpxG4/hqdefault.jpg',
        'qw--VYLpxG4',
        'Beginner',
        'English',
        true,
        1200,
        ${tx.json([
          "Normalize tables with proper foreign keys and constraints",
          "Optimize slow queries with B-tree and composite indexes",
          "Configure pooled connections for serverless deployment",
        ])},
        ${tx.json(["Basic programming experience"])},
        true,
        'published',
        NOW() - INTERVAL '7 days'
      )
      ON CONFLICT (id) DO NOTHING
    `;

    await tx`
      INSERT INTO course_modules (id, course_id, title, sort_order)
      VALUES ('mod-pg-1', ${course2Id}, 'Module 1: Relational Foundations', 1)
      ON CONFLICT (id) DO NOTHING
    `;

    await tx`
      INSERT INTO lessons (
        id, module_id, title, type, sort_order, duration_minutes, is_preview,
        youtube_url, youtube_video_id, reading_markdown
      )
      VALUES
        (
          'les-pg-1',
          'mod-pg-1',
          'PostgreSQL Full Tutorial',
          'video',
          1,
          40,
          true,
          'https://www.youtube.com/watch?v=qw--VYLpxG4',
          'qw--VYLpxG4',
          NULL
        ),
        (
          'les-pg-2',
          'mod-pg-1',
          'TypeScript Essentials for Backend Engineers',
          'video',
          2,
          30,
          false,
          'https://www.youtube.com/watch?v=d56mG7DezGs',
          'd56mG7DezGs',
          NULL
        )
      ON CONFLICT (id) DO NOTHING
    `;

    // Pending course for Admin Course Quality Audit queue
    await tx`
      INSERT INTO courses (
        id, instructor_id, category_id, title, slug, subtitle, summary, description,
        thumbnail_url, promo_youtube_id, level, language, is_paid, price_etb,
        what_you_will_learn, prerequisites, certificate_available, status
      )
      VALUES (
        'crs-js-fundamentals-pending',
        ${instructor.userId},
        'cat-web-dev',
        'JavaScript Engineering Essentials',
        'javascript-engineering-essentials',
        'Core language concepts for aspiring web developers',
        'A practical walkthrough of closures, async/await, and DOM fundamentals.',
        'Submitted for Academic Review Board audit prior to marketplace publication.',
        'https://img.youtube.com/vi/PkZNo7MFNFg/hqdefault.jpg',
        'PkZNo7MFNFg',
        'Beginner',
        'English',
        true,
        800,
        ${tx.json(["Understand closures and prototypes", "Write clean async/await flows"])},
        ${tx.json(["None"])},
        true,
        'pending_review'
      )
      ON CONFLICT (id) DO NOTHING
    `;

    // Sample enrollment + progress + review + announcement
    await tx`
      INSERT INTO enrollments (
        id, user_id, course_id, payment_status, amount_paid_etb,
        instructor_royalty_etb, platform_fee_etb
      )
      VALUES
        ('enr-demo-1', ${student.userId}, ${course1Id}, 'free', 0, 0, 0),
        ('enr-demo-2', ${student.userId}, ${course2Id}, 'demo_paid', 1200, 1020, 180)
      ON CONFLICT (id) DO NOTHING
    `;

    await tx`
      INSERT INTO lesson_progress (user_id, lesson_id)
      VALUES (${student.userId}, 'les-nx-1')
      ON CONFLICT (user_id, lesson_id) DO NOTHING
    `;

    await tx`
      INSERT INTO course_reviews (id, course_id, user_id, rating, comment)
      VALUES (
        'rev-demo-1',
        ${course1Id},
        ${student.userId},
        5,
        'Clear architectural explanations and great security checklist!'
      )
      ON CONFLICT (id) DO NOTHING
    `;

    await tx`
      INSERT INTO course_announcements (id, course_id, author_id, title, content, is_pinned)
      VALUES (
        'ann-demo-1',
        ${course1Id},
        ${instructor.userId},
        'Welcome to Next.js Full-Stack Mastery',
        'All video lessons embed cleanly via YouTube. Complete the Module 2 quiz to track your progress.',
        true
      )
      ON CONFLICT (id) DO NOTHING
    `;

    // Sample payout request for Admin Treasury queue
    await tx`
      INSERT INTO payout_requests (
        id, instructor_id, amount_etb, channel, account_details, status, notes
      )
      VALUES (
        'pay-demo-1',
        ${instructor.userId},
        1020,
        'telebirr',
        ${tx.json({ telebirrPhone: "+251911223344" })},
        'pending',
        'Royalty withdrawal from PostgreSQL & TypeScript Architecture enrollments.'
      )
      ON CONFLICT (id) DO NOTHING
    `;

    // Real SHA-256 hash-chained seed audit entry
    const existingAudit = await tx`SELECT id FROM audit_logs WHERE id = 'audit-seed-1' LIMIT 1`;
    if (existingAudit.length === 0) {
      const prevHash = "0".repeat(64);
      const payload = {
        actorId: admin.userId,
        actionType: "policy_updated",
        targetEntity: "platform_settings",
        targetId: "default",
        summary: "Initialized default 85/15 revenue split policy during database seed.",
      };
      const entryHash = computeAuditHash(prevHash, payload);
      await tx`
        INSERT INTO audit_logs (
          id, actor_id, actor_name, actor_role, action_type,
          target_entity, target_id, summary, prev_hash, entry_hash, ip_address
        )
        VALUES (
          'audit-seed-1',
          ${admin.userId},
          ${adminName},
          'admin',
          ${payload.actionType},
          ${payload.targetEntity},
          ${payload.targetId},
          ${payload.summary},
          ${prevHash},
          ${entryHash},
          '127.0.0.1'
        )
      `;
    }

    return { admin, instructor, student };
  });

  console.log("Seed completed successfully:");
  console.log(`- Admin (${summary.admin.action}): ${summary.admin.email}`);
  console.log(`- Instructor (${summary.instructor.action}): ${summary.instructor.email}`);
  console.log(`- Student (${summary.student.action}): ${summary.student.email}`);
} finally {
  await sql.end();
}
