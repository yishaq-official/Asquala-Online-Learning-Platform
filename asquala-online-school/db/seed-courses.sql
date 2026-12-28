-- Supplemental idempotent course catalog seed with verified embeddable YouTube tutorials.
-- Requires the base demo instructor (neg_gdCCFVDmKVHp1HaPBJB_KMTyax8T) and categories from db/seed.mjs.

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

INSERT INTO courses (id, instructor_id, category_id, title, slug, subtitle, description, thumbnail_url, level, language, is_paid, price_etb, duration_hours, what_you_will_learn, prerequisites, status, published_at)
VALUES ('crs-docker-cicd', 'neg_gdCCFVDmKVHp1HaPBJB_KMTyax8T', 'cat-cloud', 'Docker & GitHub Actions CI/CD', 'docker-github-actions-cicd', 'Containerize applications and automate testing and deployments', 'Eliminate "works on my machine" issues with reproducible Docker containers and automate tests, type checks, and deployments using GitHub Actions pipelines.', 'https://img.youtube.com/vi/pg19Z8LL06w/hqdefault.jpg', 'Intermediate', 'English', true, 1100, NULL, '["Write clean Dockerfiles and orchestrate local services","Understand container networking and persistent volumes","Build automated CI/CD pipelines with GitHub Actions"]'::jsonb, '["Basic CLI and Git knowledge"]'::jsonb, 'published', '2026-12-26T17:59:32.487972')
ON CONFLICT (id) DO NOTHING;

INSERT INTO courses (id, instructor_id, category_id, title, slug, subtitle, description, thumbnail_url, level, language, is_paid, price_etb, duration_hours, what_you_will_learn, prerequisites, status, published_at)
VALUES ('crs-figma-uiux', 'neg_gdCCFVDmKVHp1HaPBJB_KMTyax8T', 'cat-ui-ux', 'UI/UX Design Systems with Figma', 'ui-ux-design-systems-figma', 'From wireframes and auto layout to reusable component libraries', 'Learn to craft intuitive, consistent digital products using Figma frames, Auto Layout, component variants, color tokens, and interactive prototypes.', 'https://img.youtube.com/vi/jwCmIBJ8Jtc/hqdefault.jpg', 'Beginner', 'English', false, 0, NULL, '["Design responsive screens using Figma Auto Layout and constraints","Build reusable components, variants, and style tokens","Create clickable prototypes for user testing and handoff"]'::jsonb, '["No prior design experience required"]'::jsonb, 'published', '2026-12-25T17:59:32.487972')
ON CONFLICT (id) DO NOTHING;

INSERT INTO courses (id, instructor_id, category_id, title, slug, subtitle, description, thumbnail_url, level, language, is_paid, price_etb, duration_hours, what_you_will_learn, prerequisites, status, published_at)
VALUES ('crs-flutter-mobile', 'neg_gdCCFVDmKVHp1HaPBJB_KMTyax8T', 'cat-mobile', 'Cross-Platform Mobile Apps: Flutter & React Native', 'cross-platform-mobile-flutter-react-native', 'Build Android and iOS apps from a single codebase', 'Learn mobile widget trees, navigation, state management, responsive mobile layouts, and platform APIs using two of the most popular cross-platform frameworks.', 'https://img.youtube.com/vi/VPvVD8t02U8/hqdefault.jpg', 'Beginner', 'English', true, 1400, NULL, '["Build native-feeling mobile screens with Flutter widgets","Create cross-platform views and navigation in React Native","Organize mobile state and API data flows cleanly"]'::jsonb, '["Basic programming fundamentals"]'::jsonb, 'published', '2026-12-24T17:59:32.487972')
ON CONFLICT (id) DO NOTHING;

INSERT INTO courses (id, instructor_id, category_id, title, slug, subtitle, description, thumbnail_url, level, language, is_paid, price_etb, duration_hours, what_you_will_learn, prerequisites, status, published_at)
VALUES ('crs-node-rest-api', 'neg_gdCCFVDmKVHp1HaPBJB_KMTyax8T', 'cat-backend-db', 'Node.js & Express REST API Engineering', 'nodejs-express-rest-api-engineering', 'Design, validate, and structure reliable RESTful backend services', 'Go from zero to building well-structured HTTP APIs with Node.js and Express, complete with validation, clean status codes, and production-ready middleware patterns.', 'https://img.youtube.com/vi/pKd0Rpw7O48/hqdefault.jpg', 'Intermediate', 'English', true, 950, NULL, '["Build CRUD REST endpoints with Express and proper HTTP status codes","Handle async errors and request validation cleanly","Structure modular Node.js backend services"]'::jsonb, '["JavaScript fundamentals"]'::jsonb, 'published', '2026-12-23T17:59:32.487972')
ON CONFLICT (id) DO NOTHING;

INSERT INTO courses (id, instructor_id, category_id, title, slug, subtitle, description, thumbnail_url, level, language, is_paid, price_etb, duration_hours, what_you_will_learn, prerequisites, status, published_at)
VALUES ('crs-python-ml', 'neg_gdCCFVDmKVHp1HaPBJB_KMTyax8T', 'cat-data-science', 'Python Machine Learning Foundations', 'python-machine-learning-foundations', 'Core supervised learning, data preparation, and model evaluation with Python', 'Understand the complete machine learning workflow from raw CSV datasets through feature preparation, model training, cross-validation, and avoiding overfitting.', 'https://img.youtube.com/vi/7eh4d6sabA0/hqdefault.jpg', 'Beginner', 'English', true, 1500, NULL, '["Prepare and split datasets cleanly for training and testing","Train classification and regression models with Python","Evaluate accuracy and prevent common overfitting pitfalls"]'::jsonb, '["Basic Python syntax"]'::jsonb, 'published', '2026-12-27T17:59:32.487972')
ON CONFLICT (id) DO NOTHING;

INSERT INTO courses (id, instructor_id, category_id, title, slug, subtitle, description, thumbnail_url, level, language, is_paid, price_etb, duration_hours, what_you_will_learn, prerequisites, status, published_at)
VALUES ('crs-tailwind-ui', 'neg_gdCCFVDmKVHp1HaPBJB_KMTyax8T', 'cat-web-dev', 'Tailwind CSS & Responsive UI Systems', 'tailwind-css-responsive-ui-systems', 'Design crisp, responsive web interfaces from scratch using utility-first CSS', 'Build fast, accessible, responsive web applications using Tailwind CSS and React components without bloated custom stylesheets.', 'https://img.youtube.com/vi/dFgzHOX84xQ/hqdefault.jpg', 'Beginner', 'English', false, 0, NULL, '["Structure responsive layouts with Flexbox and CSS Grid","Build reusable component styling with design tokens","Pair utility-first CSS cleanly with React"]'::jsonb, '["Basic HTML and CSS"]'::jsonb, 'published', '2026-12-22T17:59:32.487972')
ON CONFLICT (id) DO NOTHING;

INSERT INTO course_modules (id, course_id, title, sort_order)
VALUES ('mod-ops-1', 'crs-docker-cicd', 'Module 1: Containers & Automated Pipelines', 1)
ON CONFLICT (id) DO NOTHING;
INSERT INTO course_modules (id, course_id, title, sort_order)
VALUES ('mod-fig-1', 'crs-figma-uiux', 'Module 1: Interface Design with Figma', 1)
ON CONFLICT (id) DO NOTHING;
INSERT INTO course_modules (id, course_id, title, sort_order)
VALUES ('mod-mob-1', 'crs-flutter-mobile', 'Module 1: Cross-Platform Mobile Foundations', 1)
ON CONFLICT (id) DO NOTHING;
INSERT INTO course_modules (id, course_id, title, sort_order)
VALUES ('mod-node-1', 'crs-node-rest-api', 'Module 1: Building REST APIs', 1)
ON CONFLICT (id) DO NOTHING;
INSERT INTO course_modules (id, course_id, title, sort_order)
VALUES ('mod-ml-1', 'crs-python-ml', 'Module 1: Applied Machine Learning Workflow', 1)
ON CONFLICT (id) DO NOTHING;
INSERT INTO course_modules (id, course_id, title, sort_order)
VALUES ('mod-tw-1', 'crs-tailwind-ui', 'Module 1: Utility-First Layout & Components', 1)
ON CONFLICT (id) DO NOTHING;

INSERT INTO quizzes (id, course_id, title, duration_minutes, passing_score_percent)
VALUES ('quiz-ml-1', 'crs-python-ml', 'Machine Learning Basics Check', 10, 70)
ON CONFLICT (id) DO NOTHING;
INSERT INTO quizzes (id, course_id, title, duration_minutes, passing_score_percent)
VALUES ('quiz-node-1', 'crs-node-rest-api', 'REST API Design Check', 10, 70)
ON CONFLICT (id) DO NOTHING;
INSERT INTO quizzes (id, course_id, title, duration_minutes, passing_score_percent)
VALUES ('quiz-ops-1', 'crs-docker-cicd', 'Docker & CI/CD Check', 10, 70)
ON CONFLICT (id) DO NOTHING;
INSERT INTO quizzes (id, course_id, title, duration_minutes, passing_score_percent)
VALUES ('quiz-tw-1', 'crs-tailwind-ui', 'Responsive CSS Check', 8, 70)
ON CONFLICT (id) DO NOTHING;

INSERT INTO quiz_questions (id, quiz_id, sort_order, question_text, code_snippet, options, correct_option_id, explanation)
VALUES ('q-ml-1', 'quiz-ml-1', 1, 'Why do we split data into separate training and test sets?', NULL, '[{"id":"a","text":"To evaluate how well the model generalizes to unseen data"},{"id":"b","text":"To reduce Python import time"},{"id":"c","text":"To make CSV files larger"}]'::jsonb, 'a', 'Testing on held-out data detects overfitting and measures real generalization.')
ON CONFLICT (id) DO NOTHING;
INSERT INTO quiz_questions (id, quiz_id, sort_order, question_text, code_snippet, options, correct_option_id, explanation)
VALUES ('q-ml-2', 'quiz-ml-1', 2, 'Which task predicts a continuous numeric value like house price?', NULL, '[{"id":"a","text":"Regression"},{"id":"b","text":"Clustering"},{"id":"c","text":"Tokenization"}]'::jsonb, 'a', 'Regression models predict continuous numeric targets.')
ON CONFLICT (id) DO NOTHING;
INSERT INTO quiz_questions (id, quiz_id, sort_order, question_text, code_snippet, options, correct_option_id, explanation)
VALUES ('q-node-1', 'quiz-node-1', 1, 'Which HTTP status code is most appropriate when a POST request creates a new resource?', NULL, '[{"id":"a","text":"200 OK"},{"id":"b","text":"201 Created"},{"id":"c","text":"404 Not Found"},{"id":"d","text":"500 Internal Server Error"}]'::jsonb, 'b', '201 Created explicitly signals that a new resource was created.')
ON CONFLICT (id) DO NOTHING;
INSERT INTO quiz_questions (id, quiz_id, sort_order, question_text, code_snippet, options, correct_option_id, explanation)
VALUES ('q-node-2', 'quiz-node-1', 2, 'Why should request bodies be validated on the server even if the frontend validates them?', NULL, '[{"id":"a","text":"Attackers can call APIs directly bypassing client forms"},{"id":"b","text":"Browsers ignore JSON types"},{"id":"c","text":"Express requires Zod to parse JSON"}]'::jsonb, 'a', 'Client validation improves UX; server validation protects security and data integrity.')
ON CONFLICT (id) DO NOTHING;
INSERT INTO quiz_questions (id, quiz_id, sort_order, question_text, code_snippet, options, correct_option_id, explanation)
VALUES ('q-ops-1', 'quiz-ops-1', 1, 'What is the main benefit of multi-stage Docker builds?', NULL, '[{"id":"a","text":"Smaller final images without build-only dev tools"},{"id":"b","text":"Disabling container networking"},{"id":"c","text":"Skipping dependency installation"}]'::jsonb, 'a', 'Multi-stage builds copy only runtime artifacts into the final image.')
ON CONFLICT (id) DO NOTHING;
INSERT INTO quiz_questions (id, quiz_id, sort_order, question_text, code_snippet, options, correct_option_id, explanation)
VALUES ('q-ops-2', 'quiz-ops-1', 2, 'When should CI checks (tests, typecheck, lint) run in a GitHub Actions workflow?', NULL, '[{"id":"a","text":"Only once a year"},{"id":"b","text":"On every push and pull request"},{"id":"c","text":"Only after production fails"}]'::jsonb, 'b', 'Running checks on every PR catches regressions before merge.')
ON CONFLICT (id) DO NOTHING;
INSERT INTO quiz_questions (id, quiz_id, sort_order, question_text, code_snippet, options, correct_option_id, explanation)
VALUES ('q-tw-1', 'quiz-tw-1', 1, 'Which Tailwind prefix applies styles starting at medium screens (>= 768px)?', NULL, '[{"id":"a","text":"sm:"},{"id":"b","text":"md:"},{"id":"c","text":"lg:"},{"id":"d","text":"xs:"}]'::jsonb, 'b', 'Tailwind uses mobile-first breakpoints; md: starts at 768px.')
ON CONFLICT (id) DO NOTHING;
INSERT INTO quiz_questions (id, quiz_id, sort_order, question_text, code_snippet, options, correct_option_id, explanation)
VALUES ('q-tw-2', 'quiz-tw-1', 2, 'Which utility prevents button text from wrapping onto two lines on narrow viewports?', NULL, '[{"id":"a","text":"whitespace-nowrap"},{"id":"b","text":"break-all"},{"id":"c","text":"overflow-hidden"}]'::jsonb, 'a', 'whitespace-nowrap keeps inline button labels cleanly on one line.')
ON CONFLICT (id) DO NOTHING;

INSERT INTO lessons (id, module_id, title, type, sort_order, duration_minutes, is_preview, youtube_url, youtube_video_id, reading_markdown, quiz_id, resources)
VALUES ('les-fig-1', 'mod-fig-1', 'Figma UI Design in 24 Minutes', 'video', 1, 24, true, 'https://www.youtube.com/watch?v=FTFaQWZBqQ8', 'FTFaQWZBqQ8', NULL, NULL, '[]'::jsonb)
ON CONFLICT (id) DO NOTHING;
INSERT INTO lessons (id, module_id, title, type, sort_order, duration_minutes, is_preview, youtube_url, youtube_video_id, reading_markdown, quiz_id, resources)
VALUES ('les-fig-2', 'mod-fig-1', 'Figma Full Course for Beginners', 'video', 2, 95, false, 'https://www.youtube.com/watch?v=jwCmIBJ8Jtc', 'jwCmIBJ8Jtc', NULL, NULL, '[]'::jsonb)
ON CONFLICT (id) DO NOTHING;
INSERT INTO lessons (id, module_id, title, type, sort_order, duration_minutes, is_preview, youtube_url, youtube_video_id, reading_markdown, quiz_id, resources)
VALUES ('les-fig-3', 'mod-fig-1', 'Accessibility & Contrast Checklist', 'reading', 3, 8, false, NULL, NULL, '## UI Accessibility Checklist

- Maintain at least **4.5:1** contrast ratio for body text.
- Give every form input a visible, associated label.
- Never rely on color alone to convey error or success state.', NULL, '[]'::jsonb)
ON CONFLICT (id) DO NOTHING;
INSERT INTO lessons (id, module_id, title, type, sort_order, duration_minutes, is_preview, youtube_url, youtube_video_id, reading_markdown, quiz_id, resources)
VALUES ('les-ml-1', 'mod-ml-1', 'Python Machine Learning Tutorial', 'video', 1, 50, true, 'https://www.youtube.com/watch?v=7eh4d6sabA0', '7eh4d6sabA0', NULL, NULL, '[]'::jsonb)
ON CONFLICT (id) DO NOTHING;
INSERT INTO lessons (id, module_id, title, type, sort_order, duration_minutes, is_preview, youtube_url, youtube_video_id, reading_markdown, quiz_id, resources)
VALUES ('les-ml-2', 'mod-ml-1', 'Machine Learning for Everybody Full Course', 'video', 2, 180, false, 'https://www.youtube.com/watch?v=i_LwzRVP7bg', 'i_LwzRVP7bg', NULL, NULL, '[]'::jsonb)
ON CONFLICT (id) DO NOTHING;
INSERT INTO lessons (id, module_id, title, type, sort_order, duration_minutes, is_preview, youtube_url, youtube_video_id, reading_markdown, quiz_id, resources)
VALUES ('les-ml-3', 'mod-ml-1', 'Model Evaluation Quick Guide', 'reading', 3, 10, false, NULL, NULL, '## Evaluating Your First Model

Always hold out a test split before fitting preprocessors or models:

- **Classification**: precision, recall, F1-score, confusion matrix
- **Regression**: MAE, RMSE, R-squared

Avoid judging a model solely by accuracy on imbalanced datasets.', NULL, '[]'::jsonb)
ON CONFLICT (id) DO NOTHING;
INSERT INTO lessons (id, module_id, title, type, sort_order, duration_minutes, is_preview, youtube_url, youtube_video_id, reading_markdown, quiz_id, resources)
VALUES ('les-ml-4', 'mod-ml-1', 'Machine Learning Basics Quiz', 'quiz', 4, 10, false, NULL, NULL, NULL, 'quiz-ml-1', '[]'::jsonb)
ON CONFLICT (id) DO NOTHING;
INSERT INTO lessons (id, module_id, title, type, sort_order, duration_minutes, is_preview, youtube_url, youtube_video_id, reading_markdown, quiz_id, resources)
VALUES ('les-mob-1', 'mod-mob-1', 'Flutter Complete Beginner Course', 'video', 1, 120, true, 'https://www.youtube.com/watch?v=VPvVD8t02U8', 'VPvVD8t02U8', NULL, NULL, '[]'::jsonb)
ON CONFLICT (id) DO NOTHING;
INSERT INTO lessons (id, module_id, title, type, sort_order, duration_minutes, is_preview, youtube_url, youtube_video_id, reading_markdown, quiz_id, resources)
VALUES ('les-mob-2', 'mod-mob-1', 'React Native Crash Course', 'video', 2, 110, false, 'https://www.youtube.com/watch?v=0-S5a0eXPoc', '0-S5a0eXPoc', NULL, NULL, '[]'::jsonb)
ON CONFLICT (id) DO NOTHING;
INSERT INTO lessons (id, module_id, title, type, sort_order, duration_minutes, is_preview, youtube_url, youtube_video_id, reading_markdown, quiz_id, resources)
VALUES ('les-mob-3', 'mod-mob-1', 'Choosing Between Flutter & React Native', 'reading', 3, 10, false, NULL, NULL, '## Framework Selection Guide

- **Flutter (Dart)**: Pixel-consistent custom UI across iOS and Android with its own rendering engine.
- **React Native (TypeScript)**: Ideal for teams already shipping React/Next.js web apps and sharing business logic.', NULL, '[]'::jsonb)
ON CONFLICT (id) DO NOTHING;
INSERT INTO lessons (id, module_id, title, type, sort_order, duration_minutes, is_preview, youtube_url, youtube_video_id, reading_markdown, quiz_id, resources)
VALUES ('les-node-1', 'mod-node-1', 'Build a REST API with Node.js & Express', 'video', 1, 60, true, 'https://www.youtube.com/watch?v=pKd0Rpw7O48', 'pKd0Rpw7O48', NULL, NULL, '[]'::jsonb)
ON CONFLICT (id) DO NOTHING;
INSERT INTO lessons (id, module_id, title, type, sort_order, duration_minutes, is_preview, youtube_url, youtube_video_id, reading_markdown, quiz_id, resources)
VALUES ('les-node-2', 'mod-node-1', 'Node.js and Express Full Course', 'video', 2, 120, false, 'https://www.youtube.com/watch?v=Oe421EPjeBE', 'Oe421EPjeBE', NULL, NULL, '[]'::jsonb)
ON CONFLICT (id) DO NOTHING;
INSERT INTO lessons (id, module_id, title, type, sort_order, duration_minutes, is_preview, youtube_url, youtube_video_id, reading_markdown, quiz_id, resources)
VALUES ('les-node-3', 'mod-node-1', 'REST API Status Codes & Validation', 'reading', 3, 10, false, NULL, NULL, '## Essential HTTP Status Codes

- `200 OK` — successful read or update
- `201 Created` — new resource persisted
- `400 Bad Request` — invalid payload
- `401 Unauthorized` — missing or invalid session
- `403 Forbidden` — authenticated but insufficient role
- `404 Not Found` — resource does not exist', NULL, '[]'::jsonb)
ON CONFLICT (id) DO NOTHING;
INSERT INTO lessons (id, module_id, title, type, sort_order, duration_minutes, is_preview, youtube_url, youtube_video_id, reading_markdown, quiz_id, resources)
VALUES ('les-node-4', 'mod-node-1', 'REST API Design Quiz', 'quiz', 4, 10, false, NULL, NULL, NULL, 'quiz-node-1', '[]'::jsonb)
ON CONFLICT (id) DO NOTHING;
INSERT INTO lessons (id, module_id, title, type, sort_order, duration_minutes, is_preview, youtube_url, youtube_video_id, reading_markdown, quiz_id, resources)
VALUES ('les-ops-1', 'mod-ops-1', 'Docker Crash Course for Beginners', 'video', 1, 60, true, 'https://www.youtube.com/watch?v=pg19Z8LL06w', 'pg19Z8LL06w', NULL, NULL, '[]'::jsonb)
ON CONFLICT (id) DO NOTHING;
INSERT INTO lessons (id, module_id, title, type, sort_order, duration_minutes, is_preview, youtube_url, youtube_video_id, reading_markdown, quiz_id, resources)
VALUES ('les-ops-2', 'mod-ops-1', 'Docker Full DevOps Course', 'video', 2, 120, false, 'https://www.youtube.com/watch?v=fqMOX6JJhGo', 'fqMOX6JJhGo', NULL, NULL, '[]'::jsonb)
ON CONFLICT (id) DO NOTHING;
INSERT INTO lessons (id, module_id, title, type, sort_order, duration_minutes, is_preview, youtube_url, youtube_video_id, reading_markdown, quiz_id, resources)
VALUES ('les-ops-3', 'mod-ops-1', 'GitHub Actions CI/CD Tutorial', 'video', 3, 90, false, 'https://www.youtube.com/watch?v=R8_veQiYBjI', 'R8_veQiYBjI', NULL, NULL, '[]'::jsonb)
ON CONFLICT (id) DO NOTHING;
INSERT INTO lessons (id, module_id, title, type, sort_order, duration_minutes, is_preview, youtube_url, youtube_video_id, reading_markdown, quiz_id, resources)
VALUES ('les-ops-4', 'mod-ops-1', 'Docker & CI/CD Quiz', 'quiz', 4, 10, false, NULL, NULL, NULL, 'quiz-ops-1', '[]'::jsonb)
ON CONFLICT (id) DO NOTHING;
INSERT INTO lessons (id, module_id, title, type, sort_order, duration_minutes, is_preview, youtube_url, youtube_video_id, reading_markdown, quiz_id, resources)
VALUES ('les-tw-1', 'mod-tw-1', 'Tailwind CSS Crash Course & Project', 'video', 1, 90, true, 'https://www.youtube.com/watch?v=dFgzHOX84xQ', 'dFgzHOX84xQ', NULL, NULL, '[]'::jsonb)
ON CONFLICT (id) DO NOTHING;
INSERT INTO lessons (id, module_id, title, type, sort_order, duration_minutes, is_preview, youtube_url, youtube_video_id, reading_markdown, quiz_id, resources)
VALUES ('les-tw-2', 'mod-tw-1', 'Building Components with React', 'video', 2, 60, false, 'https://www.youtube.com/watch?v=SqcY0GlETPk', 'SqcY0GlETPk', NULL, NULL, '[]'::jsonb)
ON CONFLICT (id) DO NOTHING;
INSERT INTO lessons (id, module_id, title, type, sort_order, duration_minutes, is_preview, youtube_url, youtube_video_id, reading_markdown, quiz_id, resources)
VALUES ('les-tw-3', 'mod-tw-1', 'Mobile-First Breakpoints Cheat Sheet', 'reading', 3, 8, false, NULL, NULL, '## Mobile-First Design

Start with styles for narrow phone screens, then enhance at larger breakpoints:

- Default: `320px+`
- `sm:` `640px+`
- `md:` `768px+`
- `lg:` `1024px+`

Use `whitespace-nowrap` on header buttons to prevent awkward wrapping on phones.', NULL, '[]'::jsonb)
ON CONFLICT (id) DO NOTHING;
INSERT INTO lessons (id, module_id, title, type, sort_order, duration_minutes, is_preview, youtube_url, youtube_video_id, reading_markdown, quiz_id, resources)
VALUES ('les-tw-4', 'mod-tw-1', 'Responsive CSS Quiz', 'quiz', 4, 8, false, NULL, NULL, NULL, 'quiz-tw-1', '[]'::jsonb)
ON CONFLICT (id) DO NOTHING;
