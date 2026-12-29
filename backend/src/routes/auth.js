import { Router } from 'express';
import { z } from 'zod';

const profileSchema = z.object({
  displayName: z.string().trim().min(1, 'Tên hiển thị không được trống').max(80).optional(),
  dailyGoal: z.number().int().min(5).max(200).optional(),
});

export function createAuthRouter(store, { requireAuth }) {
  const router = Router();

  router.get('/me', requireAuth, async (req, res, next) => {
    try {
      const profile = await store.getOrCreateProfile(req.user.uid, req.user.displayName);
      return res.json({
        user: {
          uid: req.user.uid,
          email: req.user.email,
          photoURL: req.user.photoURL,
          displayName: profile.displayName || req.user.displayName,
          dailyGoal: profile.dailyGoal ?? 25,
          streakDays: profile.streakDays ?? 0,
          lastStudyDate: profile.lastStudyDate || null,
          createdAt: profile.createdAt || null,
        },
      });
    } catch (err) {
      return next(err);
    }
  });

  router.patch('/profile', requireAuth, async (req, res, next) => {
    try {
      const parsed = profileSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Dữ liệu hồ sơ không hợp lệ.' });
      }
      const profile = await store.updateProfile(req.user.uid, parsed.data);
      return res.json({
        user: {
          uid: req.user.uid,
          email: req.user.email,
          photoURL: req.user.photoURL,
          displayName: profile.displayName,
          dailyGoal: profile.dailyGoal,
          streakDays: profile.streakDays,
          lastStudyDate: profile.lastStudyDate || null,
          createdAt: profile.createdAt || null,
        },
      });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}
