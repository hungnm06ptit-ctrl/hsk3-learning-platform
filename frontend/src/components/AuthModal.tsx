import { useState } from 'react';
import { X, ExternalLink, LogIn } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function AuthModal() {
  const {
    authModalOpen,
    closeAuthModal,
    signInWithGoogle,
    authError,
    needsStandaloneBrowser,
    standaloneUrl,
  } = useAuth();
  const [submitting, setSubmitting] = useState(false);

  if (!authModalOpen) return null;

  const handleGoogleSignIn = async () => {
    setSubmitting(true);
    try {
      await signInWithGoogle();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="modal-backdrop"
      onClick={closeAuthModal}
      role="dialog"
      aria-modal="true"
      aria-label="Đăng nhập bằng Google"
    >
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 16 }}>
          <div>
            <h2>Đăng nhập để lưu tiến độ</h2>
            <p className="text-muted" style={{ fontSize: '0.88rem', marginTop: 4 }}>
              Đồng bộ từ vựng đã thuộc, lịch ôn Flashcard SRS, ghi chú ngữ pháp, kết quả tập viết chữ Hán và lịch sử thi thử HSK 3.0 trên mọi thiết bị.
            </p>
          </div>
          <button id="close-auth-modal" type="button" className="btn-icon" onClick={closeAuthModal} aria-label="Đóng">
            <X size={18} />
          </button>
        </div>

        {authError && <div className="alert-error">{authError}</div>}

        <button
          id="google-signin-btn"
          type="button"
          className="btn btn-primary"
          style={{ width: '100%', padding: '12px 16px', fontSize: '0.95rem' }}
          onClick={handleGoogleSignIn}
          disabled={submitting}
        >
          <LogIn size={17} />
          <span>{submitting ? 'Đang mở đăng nhập Google...' : 'Đăng nhập bằng Google'}</span>
        </button>

        {needsStandaloneBrowser && standaloneUrl && (
          <div
            style={{
              marginTop: 14,
              padding: '12px 14px',
              borderRadius: 'var(--radius-md)',
              background: 'var(--bg-subtle)',
              fontSize: '0.84rem',
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
            }}
          >
            <span className="text-muted">
              Nếu cửa sổ đăng nhập bị chặn trong khung xem trước, hãy mở ứng dụng trên tab trình duyệt riêng:
            </span>
            <a
              id="open-browser-signin-link"
              href={standaloneUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-secondary btn-sm"
              style={{ alignSelf: 'flex-start' }}
            >
              <ExternalLink size={14} />
              <span>Open in Browser to Sign In</span>
            </a>
          </div>
        )}
      </div>
    </div>
  );
}
