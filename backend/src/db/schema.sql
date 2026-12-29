PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT NOT NULL UNIQUE,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  display_name TEXT NOT NULL,
  daily_goal INTEGER NOT NULL DEFAULT 25,
  streak_days INTEGER NOT NULL DEFAULT 0,
  last_study_date TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS lessons (
  id INTEGER PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  lesson_order INTEGER NOT NULL,
  unit TEXT NOT NULL,
  title TEXT NOT NULL,
  title_zh TEXT NOT NULL,
  description TEXT NOT NULL,
  topics_json TEXT NOT NULL,
  vocab_count INTEGER NOT NULL DEFAULT 0,
  grammar_count INTEGER NOT NULL DEFAULT 0,
  writing_char_count INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS vocabulary (
  id TEXT PRIMARY KEY,
  no INTEGER NOT NULL,
  hanzi TEXT NOT NULL,
  hanzi_official TEXT NOT NULL,
  traditional TEXT NOT NULL,
  pinyin TEXT NOT NULL,
  pinyin_numbered TEXT NOT NULL,
  level INTEGER NOT NULL,
  pos TEXT NOT NULL DEFAULT '',
  pos_en_json TEXT NOT NULL DEFAULT '[]',
  vi TEXT NOT NULL,
  en TEXT NOT NULL,
  example_zh TEXT NOT NULL DEFAULT '',
  example_pinyin TEXT NOT NULL DEFAULT '',
  example_en TEXT NOT NULL DEFAULT '',
  example_cloze TEXT NOT NULL DEFAULT '',
  hsk2_level INTEGER,
  change_type TEXT NOT NULL DEFAULT 'same',
  topic_tags_json TEXT NOT NULL DEFAULT '[]',
  register TEXT NOT NULL DEFAULT 'neutral',
  tone_pattern TEXT NOT NULL DEFAULT '',
  tone_sandhi_surface TEXT NOT NULL DEFAULT '',
  has_neutral_tone INTEGER NOT NULL DEFAULT 0,
  has_erhua INTEGER NOT NULL DEFAULT 0,
  chars_json TEXT NOT NULL DEFAULT '[]',
  lesson_id INTEGER REFERENCES lessons(id)
);

CREATE INDEX IF NOT EXISTS idx_vocab_level ON vocabulary(level);
CREATE INDEX IF NOT EXISTS idx_vocab_lesson ON vocabulary(lesson_id);
CREATE INDEX IF NOT EXISTS idx_vocab_hanzi ON vocabulary(hanzi);
CREATE INDEX IF NOT EXISTS idx_vocab_change ON vocabulary(change_type);

CREATE TABLE IF NOT EXISTS grammar_points (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL,
  sort_order INTEGER NOT NULL,
  level INTEGER NOT NULL,
  lesson_id INTEGER REFERENCES lessons(id),
  category TEXT NOT NULL,
  title TEXT NOT NULL,
  title_raw TEXT NOT NULL DEFAULT '',
  formula TEXT NOT NULL DEFAULT '',
  explanation_vi TEXT NOT NULL DEFAULT '',
  tips_vi TEXT NOT NULL DEFAULT '',
  raw_pdf_notes TEXT NOT NULL DEFAULT '',
  examples_json TEXT NOT NULL DEFAULT '[]',
  exercise_json TEXT
);

CREATE INDEX IF NOT EXISTS idx_grammar_level ON grammar_points(level);
CREATE INDEX IF NOT EXISTS idx_grammar_lesson ON grammar_points(lesson_id);
CREATE INDEX IF NOT EXISTS idx_grammar_cat ON grammar_points(category);

CREATE TABLE IF NOT EXISTS characters (
  char TEXT PRIMARY KEY,
  pinyin_json TEXT NOT NULL DEFAULT '[]',
  char_level INTEGER NOT NULL,
  writing_level INTEGER,
  radical TEXT NOT NULL DEFAULT '',
  stroke_count INTEGER NOT NULL DEFAULT 0,
  words_json TEXT NOT NULL DEFAULT '[]',
  lesson_id INTEGER REFERENCES lessons(id)
);

CREATE INDEX IF NOT EXISTS idx_char_level ON characters(char_level);
CREATE INDEX IF NOT EXISTS idx_char_writing ON characters(writing_level);
CREATE INDEX IF NOT EXISTS idx_char_lesson ON characters(lesson_id);

CREATE TABLE IF NOT EXISTS user_vocab_progress (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  vocab_id TEXT NOT NULL REFERENCES vocabulary(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'learning',
  repetitions INTEGER NOT NULL DEFAULT 0,
  interval_days INTEGER NOT NULL DEFAULT 0,
  ease_factor REAL NOT NULL DEFAULT 2.5,
  lapses INTEGER NOT NULL DEFAULT 0,
  next_review_at TEXT,
  last_reviewed_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (user_id, vocab_id)
);

CREATE INDEX IF NOT EXISTS idx_uvp_user_next ON user_vocab_progress(user_id, next_review_at);

CREATE TABLE IF NOT EXISTS user_grammar_progress (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  grammar_id TEXT NOT NULL REFERENCES grammar_points(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'studying',
  notes TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (user_id, grammar_id)
);

CREATE TABLE IF NOT EXISTS user_char_progress (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  char TEXT NOT NULL REFERENCES characters(char) ON DELETE CASCADE,
  practiced_count INTEGER NOT NULL DEFAULT 0,
  quiz_passed INTEGER NOT NULL DEFAULT 0,
  mastered INTEGER NOT NULL DEFAULT 0,
  last_practiced_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (user_id, char)
);

CREATE TABLE IF NOT EXISTS user_bookmarks (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  item_type TEXT NOT NULL,
  item_id TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (user_id, item_type, item_id)
);

CREATE TABLE IF NOT EXISTS quiz_attempts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  mode TEXT NOT NULL,
  level INTEGER NOT NULL DEFAULT 3,
  lesson_id INTEGER,
  total_questions INTEGER NOT NULL,
  correct_count INTEGER NOT NULL,
  score_percent REAL NOT NULL,
  duration_seconds INTEGER NOT NULL DEFAULT 0,
  details_json TEXT NOT NULL DEFAULT '[]',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_quiz_user ON quiz_attempts(user_id, created_at);

CREATE TABLE IF NOT EXISTS study_logs (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  study_date TEXT NOT NULL,
  actions_count INTEGER NOT NULL DEFAULT 0,
  reviews_count INTEGER NOT NULL DEFAULT 0,
  quizzes_count INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, study_date)
);
