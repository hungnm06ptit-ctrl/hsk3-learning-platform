import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, AlertCircle, StickyNote, Settings, Trash2, Save, LogIn } from 'lucide-react';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { AudioButton } from '../components/AudioButton';
import { ToneText } from '../components/ToneText';

interface BookmarksPayload {
  vocab: Array<{
    id: string;
    no: number;
    hanzi: string;
    pinyin: string;
    vi: string;
    level: number;
    pos: string;
    status: string;
  }>;
  grammar: Array<{
    id: string;
    code: string;
    title: string;
    formula: string;
    category: string;
    status: string;
    notes: string;
  }>;
  characters: Array<{
    char: string;
    pinyin: string[];
    charLevel: number;
    writingLevel: number | null;
    radical: string;
    strokeCount: number;
    mastered: boolean;
  }>;
  weakWords: Array<{
    id: string;
    hanzi: string;
    pinyin: string;
    vi: string;
    level: number;
    lapses: number;
    easeFactor: number;
  }>;
  notes: Array<{
    id: string;
    code: string;
    title: string;
    formula: string;
    notes: string;
    status: string;
  }>;
}

export function NotebookPage() {
  const { user, signInWithGoogle, updateProfile } = useAuth();
  const userUid = user?.uid ?? null;
  const [data, setData] = useState<BookmarksPayload | null>(null);
  const [loading, setLoading] = useState(false);
  const [tab, setTab] = useState<'vocab' | 'grammar' | 'chars' | 'weak' | 'notes' | 'settings'>('vocab');

  const [displayName, setDisplayName] = useState('');
  const [dailyGoal, setDailyGoal] = useState(25);
  const [savedMsg, setSavedMsg] = useState('');

  useEffect(() => {
    if (!user) return;
    setDisplayName(user.displayName);
    setDailyGoal(user.dailyGoal);
  }, [user?.displayName, user?.dailyGoal]);

  useEffect(() => {
    if (!userUid) {
      setData(null);
      return;
    }
    setLoading(true);
    apiRequest<BookmarksPayload>('/bookmarks')
      .then(setData)
      .finally(() => setLoading(false));

    // Real-time owner-scoped listener aligned with firestore.rules
    const q = query(collection(db, 'bookmarks'), where('ownerId', '==', userUid));
    const unsub = onSnapshot(
      q,
      () => {
        apiRequest<BookmarksPayload>('/bookmarks')
          .then(setData)
          .catch(() => {});
      },
      (err) => {
        try {
          handleFirestoreError(err, OperationType.LIST, 'bookmarks');
        } catch {
          // Structured error logged
        }
      }
    );

    return () => unsub();
  }, [userUid]);

  const handleRemoveBookmark = async (itemType: 'vocab' | 'grammar' | 'char', itemId: string) => {
    await apiRequest('/bookmarks/toggle', {
      method: 'POST',
      body: { itemType, itemId },
    });
    setData((prev) => {
      if (!prev) return prev;
      if (itemType === 'vocab') return { ...prev, vocab: prev.vocab.filter((v) => v.id !== itemId) };
      if (itemType === 'grammar') return { ...prev, grammar: prev.grammar.filter((g) => g.id !== itemId) };
      return { ...prev, characters: prev.characters.filter((c) => c.char !== itemId) };
    });
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateProfile({ displayName, dailyGoal });
    setSavedMsg('Đã cập nhật hồ sơ học tập!');
    window.setTimeout(() => setSavedMsg(''), 2000);
  };

  if (!user) {
    return (
      <div className="surface surface-pad" style={{ textAlign: 'center', padding: '56px 24px', maxWidth: 560, margin: '20px auto' }}>
        <Bookmark size={38} style={{ color: 'var(--accent-primary)', marginBottom: 12 }} />
        <h1>Sổ tay học tập cá nhân</h1>
        <p className="text-muted" style={{ marginTop: 8 }}>
          Đăng nhập bằng Google để lưu từ vựng khó, tổng hợp các từ hay quên từ SRS, ghi chú ngữ pháp riêng và tùy chỉnh mục tiêu học mỗi ngày.
        </p>
        <button id="notebook-login-btn" type="button" className="btn btn-primary" style={{ marginTop: 18 }} onClick={() => signInWithGoogle()}>
          <LogIn size={16} />
          <span>Đăng nhập bằng Google</span>
        </button>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Sổ tay của tôi</h1>
          <p className="page-subtitle">
            Quản lý các mục đã đánh dấu, danh sách từ hay quên cần ôn lại và ghi chú ngữ pháp cá nhân.
          </p>
        </div>
        <Link to="/flashcards" className="btn btn-secondary btn-sm">
          Ôn lại bằng Flashcard SRS
        </Link>
      </div>

      <div className="tab-bar">
        <button type="button" className={`tab-btn ${tab === 'vocab' ? 'active' : ''}`} onClick={() => setTab('vocab')}>
          Từ vựng ({data?.vocab.length ?? 0})
        </button>
        <button type="button" className={`tab-btn ${tab === 'grammar' ? 'active' : ''}`} onClick={() => setTab('grammar')}>
          Ngữ pháp ({data?.grammar.length ?? 0})
        </button>
        <button type="button" className={`tab-btn ${tab === 'chars' ? 'active' : ''}`} onClick={() => setTab('chars')}>
          Chữ Hán ({data?.characters.length ?? 0})
        </button>
        <button type="button" className={`tab-btn ${tab === 'weak' ? 'active' : ''}`} onClick={() => setTab('weak')}>
          <AlertCircle size={14} style={{ verticalAlign: -2, marginRight: 4 }} />
          Hay nhầm ({data?.weakWords.length ?? 0})
        </button>
        <button type="button" className={`tab-btn ${tab === 'notes' ? 'active' : ''}`} onClick={() => setTab('notes')}>
          <StickyNote size={14} style={{ verticalAlign: -2, marginRight: 4 }} />
          Ghi chú ({data?.notes.length ?? 0})
        </button>
        <button type="button" className={`tab-btn ${tab === 'settings' ? 'active' : ''}`} onClick={() => setTab('settings')}>
          <Settings size={14} style={{ verticalAlign: -2, marginRight: 4 }} />
          Cài đặt
        </button>
      </div>

      {loading ? (
        <div className="surface surface-pad text-muted">Đang tải sổ tay của bạn...</div>
      ) : tab === 'vocab' ? (
        !data?.vocab.length ? (
          <div className="surface surface-pad text-muted">
            Bạn chưa đánh dấu từ vựng nào. Nhấn biểu tượng Bookmark khi xem chi tiết từ trong mục Từ vựng để lưu vào đây.
          </div>
        ) : (
          <div className="vocab-grid">
            {data.vocab.map((w) => (
              <div key={w.id} className="vocab-card" style={{ cursor: 'default' }}>
                <div className="vocab-card-head">
                  <div>
                    <div className="vocab-hanzi">{w.hanzi}</div>
                    <ToneText pinyin={w.pinyin} className="vocab-pinyin" />
                  </div>
                  <div style={{ display: 'flex', gap: 5 }}>
                    <AudioButton text={w.hanzi} />
                    <button
                      type="button"
                      className="btn-icon"
                      onClick={() => handleRemoveBookmark('vocab', w.id)}
                      title="Bỏ lưu"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
                <div className="vocab-vi">{w.vi}</div>
              </div>
            ))}
          </div>
        )
      ) : tab === 'grammar' ? (
        !data?.grammar.length ? (
          <div className="surface surface-pad text-muted">Chưa có điểm ngữ pháp nào được lưu.</div>
        ) : (
          <div className="grammar-list">
            {data.grammar.map((g) => (
              <div key={g.id} className="grammar-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                  <div>
                    <span className="badge badge-primary" style={{ marginRight: 8 }}>{g.code}</span>
                    <strong>{g.title}</strong>
                  </div>
                  <button
                    type="button"
                    className="btn-icon"
                    onClick={() => handleRemoveBookmark('grammar', g.id)}
                    title="Bỏ lưu"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
                {g.formula && <div className="grammar-formula">{g.formula}</div>}
              </div>
            ))}
          </div>
        )
      ) : tab === 'chars' ? (
        !data?.characters.length ? (
          <div className="surface surface-pad text-muted">Chưa có chữ Hán nào được lưu.</div>
        ) : (
          <div className="char-tile-grid">
            {data.characters.map((c) => (
              <Link
                key={c.char}
                to={`/characters?char=${encodeURIComponent(c.char)}`}
                className={`char-tile ${c.mastered ? 'mastered' : ''}`}
              >
                <span className="char-tile-glyph">{c.char}</span>
                <span className="char-tile-py">{c.pinyin[0]}</span>
              </Link>
            ))}
          </div>
        )
      ) : tab === 'weak' ? (
        !data?.weakWords.length ? (
          <div className="surface surface-pad text-muted">
            Tuyệt vời! Bạn chưa có từ vựng nào bị nhầm nhiều lần trong lịch sử ôn tập SRS.
          </div>
        ) : (
          <div className="vocab-grid">
            {data.weakWords.map((w) => (
              <div key={w.id} className="vocab-card" style={{ cursor: 'default' }}>
                <div className="vocab-card-head">
                  <div>
                    <div className="vocab-hanzi">{w.hanzi}</div>
                    <ToneText pinyin={w.pinyin} className="vocab-pinyin" />
                  </div>
                  <AudioButton text={w.hanzi} />
                </div>
                <div className="vocab-vi">{w.vi}</div>
                <div style={{ marginTop: 'auto', paddingTop: 6 }}>
                  <span className="badge badge-primary">Nhầm {w.lapses} lần</span>
                </div>
              </div>
            ))}
          </div>
        )
      ) : tab === 'notes' ? (
        !data?.notes.length ? (
          <div className="surface surface-pad text-muted">
            Chưa có ghi chú cá nhân nào. Hãy mở bất kỳ điểm ngữ pháp nào để ghi lại ví dụ tự đặt của riêng bạn.
          </div>
        ) : (
          <div className="grammar-list">
            {data.notes.map((n) => (
              <div key={n.id} className="grammar-card">
                <div style={{ marginBottom: 8 }}>
                  <span className="badge badge-primary" style={{ marginRight: 8 }}>{n.code}</span>
                  <strong>{n.title}</strong>
                </div>
                <div className="example-box">{n.notes}</div>
              </div>
            ))}
          </div>
        )
      ) : (
        <form className="surface surface-pad" style={{ maxWidth: 480 }} onSubmit={handleSaveSettings}>
          <h2 style={{ marginBottom: 14 }}>Hồ sơ & Mục tiêu hằng ngày</h2>
          <div className="form-field">
            <label className="form-label" htmlFor="set-display-name">Tên hiển thị</label>
            <input
              id="set-display-name"
              className="input"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              required
            />
          </div>
          <div className="form-field">
            <label className="form-label" htmlFor="set-daily-goal">Mục tiêu lượt học mỗi ngày</label>
            <input
              id="set-daily-goal"
              type="number"
              className="input"
              min={5}
              max={200}
              value={dailyGoal}
              onChange={(e) => setDailyGoal(Number(e.target.value))}
              required
            />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button id="save-profile-btn" type="submit" className="btn btn-primary">
              <Save size={15} />
              <span>Lưu thay đổi</span>
            </button>
            {savedMsg && <span style={{ color: 'var(--accent-jade)', fontSize: '0.86rem', fontWeight: 600 }}>{savedMsg}</span>}
          </div>
        </form>
      )}
    </div>
  );
}
