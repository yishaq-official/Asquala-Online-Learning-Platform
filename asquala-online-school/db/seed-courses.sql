-- Supplemental idempotent course catalog seed with verified embeddable YouTube tutorials.
-- Requires the base demo instructor (neg_gdCCFVDmKVHp1HaPBJB_KMTyax8T) from db/seed.mjs or Supabase seed.

INSERT INTO categories (id, name, slug, description, icon_name, popular_tags, is_active)
VALUES (
  'cat-data-science',
  'Data Science',
  'data-science',
  'Python analytics, machine learning pipelines, and applied AI engineering.',
  'BarChart3',
  '["Python","Machine Learning","Scikit-Learn","Data Analysis"]'::jsonb,
  true
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO course_modules (id, course_id, title, sort_order)
VALUES ('mod-js-1', 'crs-js-fundamentals-pending', 'Module 1: Core JavaScript', 1)
ON CONFLICT (id) DO NOTHING;

INSERT INTO lessons (id, module_id, title, type, sort_order, duration_minutes, is_preview, youtube_url, youtube_video_id)
VALUES ('les-js-1', 'mod-js-1', 'Learn JavaScript Full Course for Beginners', 'video', 1, 180, true, 'https://www.youtube.com/watch?v=PkZNo7MFNFg', 'PkZNo7MFNFg')
ON CONFLICT (id) DO NOTHING;

-- Courses:
--  1. Tailwind CSS & Responsive UI Systems (Web Development, Free) — dFgzHOX84xQ, SqcY0GlETPk
--  2. Node.js & Express REST API Engineering (Backend & DB, ETB 950) — pKd0Rpw7O48, Oe421EPjeBE
--  3. Cross-Platform Mobile Apps: Flutter & React Native (Mobile Apps, ETB 1400) — VPvVD8t02U8, 0-S5a0eXPoc
--  4. UI/UX Design Systems with Figma (UI/UX Design, Free) — FTFaQWZBqQ8, jwCmIBJ8Jtc
--  5. Docker & GitHub Actions CI/CD (Cloud & DevOps, ETB 1100) — pg19Z8LL06w, fqMOX6JJhGo, R8_veQiYBjI
--  6. Python Machine Learning Foundations (Data Science, ETB 1500) — 7eh4d6sabA0, i_LwzRVP7bg
