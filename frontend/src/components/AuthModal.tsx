import React, { useState } from 'react';
import { X, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ApiError } from '../api/client';

export function AuthModal() {
  const { authModalOpen, closeAuthModal, login, register, loginDemo } = useAuth();
  const [tab, setTab] = useState<'login' | 'register'>('login');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!authModalOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (tab === 'login') {
        await login(identifier, password);
      } else {
        await register({ username, email, password, displayName });
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Không thể thực hiện yêu cầu.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemo = async () => {
    setError('');
    setSubmitting(true);
    try {
      await loginDemo();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Không thể đăng nhập tài khoản demo.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={closeAuthModal} role="dialog" aria-modal="true" aria-label="Đăng nhập tài khoản">
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
          <div>
            <h2>{tab === 'login' ? 'Đăng nhập học tập' : 'Tạo tài khoản mới'}</h2>
            <p className="text-muted" style={{ fontSize: '0.85rem', marginTop: 2 }}>
              Đồng bộ tiến độ HSK 3.0, lịch ôn SRS, ghi chú ngữ pháp và lịch sử thi thử.
            </p>
          </div>
          <button id="close-auth-modal" type="button" className="btn-icon" onClick={closeAuthModal} aria-label="Đóng">
            <X size={18} />
          </button>
        </div>

        <div className="tab-bar" style={{ marginBottom: 16 }}>
          <button
            id="auth-tab-login"
            type="button"
            className={`tab-btn ${tab === 'login' ? 'active' : ''}`}
            onClick={() => {
              setTab('login');
              setError('');
            }}
          >
            Đăng nhập
          </button>
          <button
            id="auth-tab-register"
            type="button"
            className={`tab-btn ${tab === 'register' ? 'active' : ''}`}
            onClick={() => {
              setTab('register');
              setError('');
            }}
          >
            Đăng ký
          </button>
        </div>

        {error && <div className="alert-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          {tab === 'login' ? (
            <>
              <div className="form-field">
                <label className="form-label" htmlFor="login-identifier">
                  Email hoặc tên đăng nhập
                </label>
                <input
                  id="login-identifier"
                  className="input"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="demo@hsk3.vn"
                  required
                />
              </div>
              <div className="form-field">
                <label className="form-label" htmlFor="login-password">
                  Mật khẩu
                </label>
                <input
                  id="login-password"
                  type="password"
                  className="input"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                />
              </div>
            </>
          ) : (
            <>
              <div className="form-field">
                <label className="form-label" htmlFor="reg-display">
                  Tên hiển thị
                </label>
                <input
                  id="reg-display"
                  className="input"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Nguyễn Mạnh Hùng"
                  required
                />
              </div>
              <div className="form-field">
                <label className="form-label" htmlFor="reg-username">
                  Tên đăng nhập
                </label>
                <input
                  id="reg-username"
                  className="input"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="hung_hsk3"
                  required
                />
              </div>
              <div className="form-field">
                <label className="form-label" htmlFor="reg-email">
                  Email
                </label>
                <input
                  id="reg-email"
                  type="email"
                  className="input"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  required
                />
              </div>
              <div className="form-field">
                <label className="form-label" htmlFor="reg-password">
                  Mật khẩu (tối thiểu 6 ký tự)
                </label>
                <input
                  id="reg-password"
                  type="password"
                  className="input"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  minLength={6}
                  required
                />
              </div>
            </>
          )}

          <button
            id="auth-submit-btn"
            type="submit"
            className="btn btn-primary"
            style={{ width: '100%', marginTop: 4 }}
            disabled={submitting}
          >
            {submitting ? 'Đang xử lý...' : tab === 'login' ? 'Đăng nhập' : 'Tạo tài khoản'}
          </button>
        </form>

        <div style={{ margin: '18px 0 12px', textAlign: 'center', fontSize: '0.8rem', color: 'var(--ink-muted)' }}>
          hoặc trải nghiệm ngay với dữ liệu mẫu
        </div>

        <button
          id="demo-login-btn"
          type="button"
          className="btn btn-secondary"
          style={{ width: '100%' }}
          onClick={handleDemo}
          disabled={submitting}
        >
          <Sparkles size={16} />
          <span>Vào nhanh tài khoản Demo (demo@hsk3.vn)</span>
        </button>
      </div>
    </div>
  );
}
