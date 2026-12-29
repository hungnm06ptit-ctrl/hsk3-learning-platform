/**
 * SM-2 Spaced Repetition Algorithm for HSK 3.0 vocabulary review.
 * rating: 0 = Again (Quên), 1 = Hard (Khó), 2 = Good (Nhớ), 3 = Easy (Dễ)
 */
export function computeSm2(current, rating) {
  let repetitions = current?.repetitions ?? 0;
  let intervalDays = current?.interval_days ?? 0;
  let easeFactor = current?.ease_factor ?? 2.5;
  let lapses = current?.lapses ?? 0;

  // Map 0..3 UI buttons to SM-2 quality 1..5
  const qualityMap = { 0: 1, 1: 3, 2: 4, 3: 5 };
  const q = qualityMap[rating] ?? 4;

  if (q < 3) {
    repetitions = 0;
    intervalDays = 0; // review again shortly (same session / 10 mins)
    lapses += 1;
    easeFactor = Math.max(1.3, easeFactor - 0.2);
  } else {
    if (repetitions === 0) {
      intervalDays = rating === 3 ? 4 : 1;
    } else if (repetitions === 1) {
      intervalDays = rating === 3 ? 8 : rating === 1 ? 3 : 6;
    } else {
      const multiplier = rating === 1 ? 1.2 : rating === 3 ? easeFactor * 1.3 : easeFactor;
      intervalDays = Math.max(1, Math.round(intervalDays * multiplier));
    }
    repetitions += 1;
    easeFactor = Math.max(
      1.3,
      Number((easeFactor + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02))).toFixed(2))
    );
  }

  const now = Date.now();
  const nextReviewAt =
    intervalDays === 0
      ? new Date(now + 10 * 60 * 1000).toISOString()
      : new Date(now + intervalDays * 86400 * 1000).toISOString();

  let status = 'learning';
  if (repetitions >= 3 && intervalDays >= 7) {
    status = 'mastered';
  }

  return {
    status,
    repetitions,
    interval_days: intervalDays,
    ease_factor: easeFactor,
    lapses,
    next_review_at: nextReviewAt,
  };
}

/**
 * Records a user learning action in study_logs and updates consecutive streak_days.
 */
export function recordStudyActivity(db, userId, { actions = 1, reviews = 0, quizzes = 0 } = {}) {
  const today = new Date().toISOString().slice(0, 10);
  const yesterday = new Date(Date.now() - 86400 * 1000).toISOString().slice(0, 10);

  db.run(
    `INSERT INTO study_logs (user_id, study_date, actions_count, reviews_count, quizzes_count)
     VALUES (?, ?, ?, ?, ?)
     ON CONFLICT(user_id, study_date) DO UPDATE SET
       actions_count = actions_count + excluded.actions_count,
       reviews_count = reviews_count + excluded.reviews_count,
       quizzes_count = quizzes_count + excluded.quizzes_count`,
    [userId, today, actions, reviews, quizzes]
  );

  const user = db.get('SELECT streak_days, last_study_date FROM users WHERE id = ?', [userId]);
  if (!user) return;

  let nextStreak = user.streak_days || 0;
  if (user.last_study_date === today) {
    if (nextStreak === 0) nextStreak = 1;
  } else if (user.last_study_date === yesterday) {
    nextStreak += 1;
  } else {
    nextStreak = 1;
  }

  db.run('UPDATE users SET streak_days = ?, last_study_date = ? WHERE id = ?', [
    nextStreak,
    today,
    userId,
  ]);
}
