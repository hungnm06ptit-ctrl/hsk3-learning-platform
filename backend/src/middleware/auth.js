export function extractToken(req) {
  const header = req.headers.authorization || '';
  if (header.startsWith('Bearer ')) {
    return header.slice(7).trim();
  }
  return null;
}

export function createAuthMiddleware(store) {
  async function verifyRequest(req) {
    const token = extractToken(req);
    if (!token) return null;
    const decoded = await store.verifyIdToken(token);
    return {
      uid: decoded.uid,
      email: decoded.email || '',
      displayName: decoded.name || (decoded.email ? decoded.email.split('@')[0] : 'Học viên HSK 3'),
      photoURL: decoded.picture || '',
      emailVerified: Boolean(decoded.email_verified),
    };
  }

  const optionalAuth = async (req, _res, next) => {
    try {
      req.user = await verifyRequest(req);
    } catch {
      req.user = null;
    }
    return next();
  };

  const requireAuth = async (req, res, next) => {
    try {
      const user = await verifyRequest(req);
      if (!user) {
        return res.status(401).json({ error: 'Vui lòng đăng nhập bằng Google để lưu tiến độ học tập.' });
      }
      req.user = user;
      return next();
    } catch {
      return res.status(401).json({ error: 'Phiên đăng nhập Google đã hết hạn, vui lòng đăng nhập lại.' });
    }
  };

  return { optionalAuth, requireAuth };
}
