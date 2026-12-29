/**
 * SM-2 Spaced Repetition Algorithm for HSK 3.0 vocabulary review.
 * rating: 0 = Again (Quên), 1 = Hard (Khó), 2 = Good (Nhớ), 3 = Easy (Dễ)
 */
export function computeSm2(current, rating) {
  let repetitions = current?.repetitions ?? 0;
  let intervalDays = current?.intervalDays ?? 0;
  let easeFactor = current?.easeFactor ?? 2.5;
  let lapses = current?.lapses ?? 0;

  const qualityMap = { 0: 1, 1: 3, 2: 4, 3: 5 };
  const q = qualityMap[rating] ?? 4;

  if (q < 3) {
    repetitions = 0;
    intervalDays = 0;
    lapses += 1;
    easeFactor = Math.max(1.3, Number((easeFactor - 0.2).toFixed(2)));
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

  const status = repetitions >= 3 && intervalDays >= 7 ? 'mastered' : 'learning';

  return {
    status,
    repetitions,
    intervalDays,
    easeFactor,
    lapses,
    nextReviewAt,
  };
}
