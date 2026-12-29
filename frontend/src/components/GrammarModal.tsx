import { useEffect, useState } from 'react';
import { X, Bookmark, CheckCircle2, Lightbulb, Save } from 'lucide-react';
import { apiRequest } from '../api/client';
import type { GrammarPoint } from '../types';
import { useAuth } from '../context/AuthContext';
import { AudioButton } from './AudioButton';

interface GrammarModalProps {
  grammar: GrammarPoint | null;
  onClose: () => void;
  onUpdated?: (updated: Partial<GrammarPoint> & { id: string }) => void;
}

export function GrammarModal({ grammar, onClose, onUpdated }: GrammarModalProps) {
  const { ensureSignedIn } = useAuth();
  const [status, setStatus] = useState<GrammarPoint['status']>('new');
  const [notes, setNotes] = useState('');
  const [bookmarked, setBookmarked] = useState(false);
  const [selectedOpt, setSelectedOpt] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  const grammarId = grammar?.id ?? null;

  useEffect(() => {
    if (!grammar) return;
    setStatus(grammar.status);
    setNotes(grammar.notes || '');
    setBookmarked(grammar.bookmarked);
    setSelectedOpt(null);
    setSavedNotice(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [grammarId]);

  if (!grammar) return null;

  const handleSaveProgress = async (nextStatus?: GrammarPoint['status']) => {
    const signed = await ensureSignedIn();
    if (!signed) return;
    const prevStatus = status;
    const targetStatus = nextStatus || status;
    setStatus(targetStatus);
    onUpdated?.({ id: grammar.id, status: targetStatus, notes });
    setSaving(true);
    try {
      await apiRequest(`/grammar/${grammar.id}/progress`, {
        method: 'POST',
        body: { status: targetStatus, notes },
      });
      setSavedNotice(true);
      window.setTimeout(() => setSavedNotice(false), 1800);
    } catch {
      setStatus(prevStatus);
      onUpdated?.({ id: grammar.id, status: prevStatus, notes });
    } finally {
      setSaving(false);
    }
  };

  const handleToggleBookmark = async () => {
    const signed = await ensureSignedIn();
    if (!signed) return;
    const prevBookmarked = bookmarked;
    const optimistic = !prevBookmarked;
    setBookmarked(optimistic);
    onUpdated?.({ id: grammar.id, bookmarked: optimistic });
    try {
      const res = await apiRequest<{ bookmarked: boolean }>('/bookmarks/toggle', {
        method: 'POST',
        body: { itemType: 'grammar', itemId: grammar.id },
      });
      setBookmarked(res.bookmarked);
      onUpdated?.({ id: grammar.id, bookmarked: res.bookmarked });
    } catch {
      setBookmarked(prevBookmarked);
      onUpdated?.({ id: grammar.id, bookmarked: prevBookmarked });
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label={grammar.title}>
      <div className="modal-card wide" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
          <div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 8 }}>
              <span className="badge badge-primary">{grammar.code}</span>
              <span className="badge badge-neutral">HSK {grammar.level}</span>
              <span className="badge badge-indigo">{grammar.category}</span>
            </div>
            <h2>{grammar.title}</h2>
            {grammar.titleRaw && grammar.titleRaw !== grammar.title && (
              <div className="text-muted hanzi" style={{ fontSize: '0.86rem', marginTop: 3 }}>
                {grammar.titleRaw}
              </div>
            )}
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            <button
              type="button"
              className={`btn-icon ${bookmarked ? 'active' : ''}`}
              onClick={handleToggleBookmark}
              title={bookmarked ? 'Bỏ lưu' : 'Lưu vào sổ tay'}
            >
              <Bookmark size={16} fill={bookmarked ? 'currentColor' : 'none'} />
            </button>
            <button type="button" className="btn-icon" onClick={onClose} aria-label="Đóng">
              <X size={18} />
            </button>
          </div>
        </div>

        {grammar.formula && <div className="grammar-formula">{grammar.formula}</div>}

        <div style={{ marginTop: 16 }}>
          <div className="form-label" style={{ marginBottom: 6 }}>
            Giải thích & Cách dùng
          </div>
          <p style={{ fontSize: '0.94rem', lineHeight: 1.65 }}>{grammar.explanationVi}</p>
        </div>

        {grammar.tipsVi && (
          <div className="grammar-tip" style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
            <Lightbulb size={17} style={{ flexShrink: 0, marginTop: 2, color: 'var(--accent-ochre)' }} />
            <span>{grammar.tipsVi}</span>
          </div>
        )}

        {/* Examples */}
        {grammar.examples && grammar.examples.length > 0 && (
          <div style={{ marginTop: 18 }}>
            <div className="form-label" style={{ marginBottom: 8 }}>
              Ví dụ minh họa ({grammar.examples.length})
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {grammar.examples.map((ex, idx) => (
                <div
                  key={idx}
                  className="example-box"
                  style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}
                >
                  <div>
                    <div className="hanzi" style={{ fontSize: '1.05rem', fontWeight: 500 }}>
                      {ex.zh}
                    </div>
                    {ex.pinyin && (
                      <div className="text-muted" style={{ fontSize: '0.84rem' }}>
                        {ex.pinyin}
                      </div>
                    )}
                    {ex.en && (
                      <div className="text-subtle" style={{ fontSize: '0.82rem' }}>
                        {ex.en}
                      </div>
                    )}
                  </div>
                  <AudioButton text={ex.zh} />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Mini interactive exercise */}
        {grammar.exercise && (
          <div style={{ marginTop: 20, paddingTop: 18, borderTop: '1px solid var(--border-subtle)' }}>
            <div className="form-label" style={{ marginBottom: 8 }}>
              Bài tập vận dụng nhanh
            </div>
            <p className="hanzi" style={{ fontWeight: 600, marginBottom: 10 }}>
              {grammar.exercise.prompt}
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 8 }}>
              {grammar.exercise.options.map((opt) => {
                const isSelected = selectedOpt === opt;
                const isCorrect = opt === grammar.exercise!.answer;
                let cls = 'quiz-option';
                if (selectedOpt) {
                  if (isCorrect) cls += ' correct';
                  else if (isSelected) cls += ' wrong';
                }
                return (
                  <button
                    key={opt}
                    type="button"
                    className={cls}
                    onClick={() => setSelectedOpt(opt)}
                  >
                    <span className="hanzi">{opt}</span>
                  </button>
                );
              })}
            </div>
            {selectedOpt && (
              <div
                style={{
                  marginTop: 10,
                  padding: '10px 14px',
                  borderRadius: 'var(--radius-md)',
                  background: selectedOpt === grammar.exercise.answer ? 'var(--accent-jade-soft)' : 'var(--danger-soft)',
                  fontSize: '0.86rem',
                }}
              >
                <strong>
                  {selectedOpt === grammar.exercise.answer ? 'Chính xác! ' : 'Chưa đúng. '}
                </strong>
                {grammar.exercise.explanation_vi}
              </div>
            )}
          </div>
        )}

        {/* Mastery & Personal Notes */}
        <div style={{ marginTop: 20, paddingTop: 18, borderTop: '1px solid var(--border-subtle)' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: 10 }}>
            <span className="form-label">Đánh dấu tiến độ & Ghi chú cá nhân</span>
            <div className="chip-row">
              {(
                [
                  ['studying', 'Đang học'],
                  ['mastered', 'Đã nắm vững'],
                ] as const
              ).map(([st, lbl]) => (
                <button
                  key={st}
                  type="button"
                  className={`chip ${status === st ? 'active' : ''}`}
                  onClick={() => handleSaveProgress(st)}
                  disabled={saving}
                >
                  {status === st && <CheckCircle2 size={14} />}
                  <span>{lbl}</span>
                </button>
              ))}
            </div>
          </div>

          <textarea
            className="textarea"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Viết ghi chú tự đặt câu hoặc mẹo ghi nhớ riêng cho điểm ngữ pháp này..."
          />
          <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 10, marginTop: 10 }}>
            {savedNotice && <span style={{ fontSize: '0.84rem', color: 'var(--accent-jade)', fontWeight: 600 }}>Đã lưu!</span>}
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => handleSaveProgress()}
              disabled={saving}
            >
              <Save size={14} />
              <span>Lưu ghi chú</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
