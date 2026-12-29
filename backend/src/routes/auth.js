import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { requireAuth, signToken } from '../middleware/auth.js';

const registerSchema = z.object({
  username: z.string().trim().min(3, 'Tên đăng nhập tối thiểu 3 ký tự').max(32).regex(/^[a-zA-Z0-9_]+$/, 'Chỉ dùng chữ, số và dấu gạch dưới'),
  email: z.string().trim().email('Email không hợp lệ'),
  password: z.string().min(6, 'Mật khẩu tối thiểu 6 ký tự').max(100),
  displayName: z.string().trim().min(2, 'Tên hiển thị tối thiểu 2 ký tự').max(60),
});

const loginSchema = z.object({
  identifier: z.string().trim().min(1, 'Nhập email hoặc tên đăng nhập'),
  password: z.string().min(1, 'Nhập mật khẩu'),
});

const profileSchema = z.object({
  displayName: z.string().trim().min(2).max(60).optional(),
  dailyGoal: z.number().int().min(5).max(200).optional(),
});

function formatUser(row) {
  return {
    id: row.id,
    username: row.username,
    email: row.email,
    displayName: row.display_name,
    dailyGoal: row.daily_goal,
    streakDays: row.streak_days,
    lastStudyDate: row.last_study_date,
    createdAt: row.created_at,
  };
}

export function createAuthRouter(db) {
  const router = Router();

  router.post('/register', (req, res) => {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Dữ liệu không hợp lệ' });
    }
    const { username, email, password, displayName } = parsed.data;
    const normalizedEmail = email.toLowerCase();
    const existing = db.get('SELECT id FROM users WHERE LOWER(email) = ? OR LOWER(username) = ?', [
      normalizedEmail,
      username.toLowerCase(),
    ]);
    if (existing) {
      return res.status(409).json({ error: 'Email hoặc tên đăng nhập đã được sử dụng.' });
    }

    const passwordHash = bcrypt.hashSync(password, 10);
    const result = db.run(
      `INSERT INTO users (username, email, password_hash, display_name) VALUES (?, ?, ?, ?)`,
      [username, normalizedEmail, passwordHash, displayName]
    );
    const user = db.get('SELECT * FROM users WHERE id = ?', [result.lastInsertRowid]);
    const token = signToken(user);
    return res.status(201).json({ token, user: formatUser(user) });
  });

  router.post('/login', (req, res) => {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Dữ liệu không hợp lệ' });
    }
    const { identifier, password } = parsed.data;
    const lower = identifier.toLowerCase();
    const user = db.get('SELECT * FROM users WHERE LOWER(email) = ? OR LOWER(username) = ?', [lower, lower]);
    if (!user || !bcrypt.compareSync(password, user.password_hash)) {
      return res.status(401).json({ error: 'Email/tên đăng nhập hoặc mật khẩu không đúng.' });
    }
    const token = signToken(user);
    return res.json({ token, user: formatUser(user) });
  });

  router.post('/demo', (_req, res) => {
    const user = db.get('SELECT * FROM users WHERE email = ?', ['demo@hsk3.vn']);
    if (!user) {
      return res.status(404).json({ error: 'Tài khoản demo chưa được khởi tạo.' });
    }
    const token = signToken(user);
    return res.json({ token, user: formatUser(user) });
  });

  router.get('/me', requireAuth, (req, res) => {
    const user = db.get('SELECT * FROM users WHERE id = ?', [req.user.id]);
    if (!user) return res.status(404).json({ error: 'Không tìm thấy tài khoản.' });
    return res.json({ user: formatUser(user) });
  });

  router.patch('/profile', requireAuth, (req, res) => {
    const parsed = profileSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Dữ liệu không hợp lệ' });
    }
    const { displayName, dailyGoal } = parsed.data;
    if (displayName !== undefined) {
      db.run('UPDATE users SET display_name = ? WHERE id = ?', [displayName, req.user.id]);
    }
    if (dailyGoal !== undefined) {
      db.run('UPDATE users SET daily_goal = ? WHERE id = ?', [dailyGoal, req.user.id]);
    }
    const user = db.get('SELECT * FROM users WHERE id = ?', [req.user.id]);
    return res.json({ user: formatUser(user) });
  });

  return router;
}
