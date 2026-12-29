import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { X, Bookmark, Check, BookOpen, PenTool } from 'lucide-react';
import { apiRequest } from '../api/client';
import type { VocabItem } from '../types';
import { useAuth } from '../context/AuthContext';
import { AudioButton } from './AudioButton';
import { ToneText } from './ToneText';
import { CHANGE_LABELS_VI, TOPIC_LABELS_VI } from '../utils/tones';
import { formatLessonBadge } from '../context/LevelContext';

interface CharBrief {
  char: string;
  pinyin: string[];
  charLevel: number;
  writingLevel: number | null;
  radical: string;
  strokeCount: number;
}

interface VocabDrawerProps {
  word: VocabItem | null;
  onClose: () => void;
  onUpdated?: (updated: Partial<VocabItem> & { id: string }) => void;
}

export function VocabDrawer({ word, onClose, onUpdated }: VocabDrawerProps) {
  const { ensureSignedIn } = useAuth();
  const [charDetails, setCharDetails] = useState<CharBrief[]>([]);
  const [status, setStatus] = useState<VocabItem['status']>('new');
  const [bookmarked, setBookmarked] = useState(false);
  const [saving, setSaving] = useState(false);

  const wordId = word?.id ?? null;

  useEffect(() => {
    if (!word) return;
    setStatus(word.status);
    setBookmarked(word.bookmarked);
    apiRequest<{ word: VocabItem; charDetails: CharBrief[] }>(`/vocabulary/${word.id}`)
      .then((res) => {
        setCharDetails(res.charDetails || []);
        setStatus(res.word.status);
        setBookmarked(res.word.bookmarked);
      })
      .catch(() => setCharDetails([]));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wordId]);

  if (!word) return null;

  const handleStatusChange = async (nextStatus: VocabItem['status']) => {
    const signed = await ensureSignedIn();
    if (!signed) return;
    const prevStatus = status;
    setStatus(nextStatus);
    onUpdated?.({ id: word.id, status: nextStatus });
    setSaving(true);
    try {
      await apiRequest(`/vocabulary/${word.id}/status`, {
        method: 'POST',
        body: { status: nextStatus },
      });
    } catch {
      setStatus(prevStatus);
      onUpdated?.({ id: word.id, status: prevStatus });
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
    onUpdated?.({ id: word.id, bookmarked: optimistic });
    try {
      const res = await apiRequest<{ bookmarked: boolean }>('/bookmarks/toggle', {
        method: 'POST',
        body: { itemType: 'vocab', itemId: word.id },
      });
      setBookmarked(res.bookmarked);
      onUpdated?.({ id: word.id, bookmarked: res.bookmarked });
    } catch {
      setBookmarked(prevBookmarked);
      onUpdated?.({ id: word.id, bookmarked: prevBookmarked });
    }
  };

  const changeInfo = CHANGE_LABELS_VI[word.change];

  return (
    <div className="drawer-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label={`Chi tiết từ ${word.hanzi}`}>
      <div className="drawer-panel" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            <span className="badge badge-indigo">HSK {word.level} (3.0)</span>
            {word.pos && <span className="badge badge-neutral">{word.pos}</span>}
            {changeInfo && <span className={`badge ${changeInfo.badgeClass}`}>{changeInfo.label}</span>}
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            <button
              id="drawer-bookmark-btn"
              type="button"
              className={`btn-icon ${bookmarked ? 'active' : ''}`}
              onClick={handleToggleBookmark}
              title={bookmarked ? 'Bỏ lưu khỏi sổ tay' : 'Lưu vào sổ tay'}
            >
              <Bookmark size={16} fill={bookmarked ? 'currentColor' : 'none'} />
            </button>
            <button id="drawer-close-btn" type="button" className="btn-icon" onClick={onClose} aria-label="Đóng">
              <X size={18} />
            </button>
          </div>
        </div>

        <div style={{ borderBottom: '1px solid var(--border-subtle)', paddingBottom: 18 }}>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 14, flexWrap: 'wrap' }}>
            <span className="hanzi-display" style={{ fontSize: '3rem' }}>
              {word.hanzi}
            </span>
            {word.traditional && word.traditional !== word.hanzi && (
              <span className="hanzi text-subtle" style={{ fontSize: '1.25rem' }} title="Chữ phồn thể">
                ({word.traditional})
              </span>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 6, flexWrap: 'wrap' }}>
            <ToneText pinyin={word.pinyin} className="vocab-pinyin" />
            <AudioButton text={word.hanzi} label="Nghe" />
            <AudioButton text={word.hanzi} rate={0.68} label="Chậm" />
          </div>

          <div style={{ marginTop: 14 }}>
            <div style={{ fontSize: '1.08rem', fontWeight: 600 }}>{word.vi}</div>
            {word.en && (
              <div className="text-muted" style={{ fontSize: '0.88rem', marginTop: 4 }}>
                English: {word.en}
              </div>
            )}
          </div>
        </div>

        {/* Status controls */}
        <div>
          <div className="form-label" style={{ marginBottom: 8 }}>
            Trạng thái ghi nhớ
          </div>
          <div className="chip-row">
            {(
              [
                ['new', 'Chưa học'],
                ['learning', 'Đang ôn tập'],
                ['mastered', 'Đã thuộc'],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                className={`chip ${status === val ? 'active' : ''}`}
                disabled={saving}
                onClick={() => handleStatusChange(val)}
              >
                {status === val && <Check size={14} />}
                <span>{label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Example sentence */}
        {word.exampleZh && (
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
              <span className="form-label">Câu ví dụ chuẩn HSK 3.0</span>
              <AudioButton text={word.exampleZh} label="Đọc câu" />
            </div>
            <div className="example-box">
              <div className="hanzi" style={{ fontSize: '1.12rem', fontWeight: 500 }}>
                {word.exampleZh}
              </div>
              {word.examplePinyin && (
                <ToneText pinyin={word.examplePinyin} className="vocab-example-py" />
              )}
              {word.exampleVi && (
                <div style={{ fontSize: '0.9rem', fontWeight: 500, color: 'var(--ink-primary)', marginTop: 2 }}>
                  {word.exampleVi}
                </div>
              )}
              {word.exampleEn && (
                <div className="text-subtle" style={{ fontSize: '0.82rem', marginTop: 2 }}>
                  {word.exampleEn}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Character breakdown */}
        {charDetails.length > 0 && (
          <div>
            <div className="form-label" style={{ marginBottom: 8 }}>
              Phân tích chữ Hán cấu thành
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(130px, 1fr))', gap: 10 }}>
              {charDetails.map((c) => (
                <Link
                  key={c.char}
                  to={`/characters?char=${encodeURIComponent(c.char)}`}
                  onClick={onClose}
                  className="example-box"
                  style={{ gap: 2, transition: 'border-color 140ms' }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span className="hanzi-display" style={{ fontSize: '1.6rem' }}>
                      {c.char}
                    </span>
                    {c.writingLevel && (
                      <span className="badge badge-primary" title={`Chữ bắt buộc viết tay HSK ${c.writingLevel}`}>
                        <PenTool size={10} /> Viết {c.writingLevel}
                      </span>
                    )}
                  </div>
                  <div className="text-muted" style={{ fontSize: '0.8rem' }}>
                    {c.pinyin.join(', ')}
                  </div>
                  <div className="text-subtle" style={{ fontSize: '0.75rem' }}>
                    Bộ {c.radical} · {c.strokeCount} nét
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* Meta tags & lesson link */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {word.topicTags && word.topicTags.length > 0 && (
            <div className="chip-row">
              {word.topicTags.map((t) => (
                <span key={t} className="badge badge-neutral">
                  {TOPIC_LABELS_VI[t] || t}
                </span>
              ))}
            </div>
          )}
          {word.lessonId && (
            <Link
              to={`/lessons/${word.lessonId}`}
              onClick={onClose}
              className="btn btn-secondary btn-sm"
              style={{ alignSelf: 'flex-start' }}
            >
              <BookOpen size={15} />
              <span>Xem trong {formatLessonBadge(word.lessonId, true)}</span>
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
