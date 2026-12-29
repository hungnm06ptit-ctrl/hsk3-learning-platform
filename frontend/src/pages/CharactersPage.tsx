import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, PenTool, CheckCircle2, Bookmark } from 'lucide-react';
import { apiRequest } from '../api/client';
import type { HanziChar } from '../types';
import { useAuth } from '../context/AuthContext';
import { useLevel, type HskLevel } from '../context/LevelContext';
import { AudioButton } from '../components/AudioButton';
import { ToneText } from '../components/ToneText';
import { HanziWriterPad } from '../components/HanziWriterPad';

interface CharsResponse {
  items: HanziChar[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
}

type CharScope = 'write2' | 'write3' | 'write4' | 'writeAll' | 'read1' | 'read4' | 'all';

function defaultScopeForLevel(lv: HskLevel): CharScope {
  if (lv === 1) return 'read1';
  if (lv === 2) return 'write2';
  if (lv === 4) return 'write4';
  return 'write3';
}

export function CharactersPage() {
  const { user, ensureSignedIn } = useAuth();
  const userUid = user?.uid ?? null;
  const { activeLevel } = useLevel();
  const [searchParams, setSearchParams] = useSearchParams();

  const [scope, setScope] = useState<CharScope>(() => defaultScopeForLevel(activeLevel));
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const [data, setData] = useState<CharsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<HanziChar | null>(null);

  const queryChar = searchParams.get('char');

  useEffect(() => {
    setScope(defaultScopeForLevel(activeLevel));
    setPage(1);
  }, [activeLevel]);

  useEffect(() => {
    if (queryChar) {
      apiRequest<{ character: HanziChar }>(`/characters/${encodeURIComponent(queryChar)}`)
        .then((res) => setSelected(res.character))
        .catch(() => {});
    }
  }, [queryChar]);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams({ page: String(page), limit: '72' });
    if (scope === 'write2') {
      params.set('level', '2');
      params.set('writingOnly', 'true');
    } else if (scope === 'write3') {
      params.set('level', '3');
      params.set('writingOnly', 'true');
    } else if (scope === 'write4') {
      params.set('level', '4');
      params.set('writingOnly', 'true');
    } else if (scope === 'writeAll') {
      params.set('level', 'all');
      params.set('writingOnly', 'true');
    } else if (scope === 'read1') {
      params.set('level', '1');
    } else if (scope === 'read4') {
      params.set('level', '4');
    } else {
      params.set('level', 'all');
    }
    if (search.trim()) params.set('search', search.trim());

    apiRequest<CharsResponse>(`/characters?${params.toString()}`)
      .then((res) => {
        setData(res);
        if (!queryChar && res.items[0]) {
          setSelected((prev) => (prev && res.items.some((i) => i.char === prev.char) ? prev : res.items[0]));
        }
      })
      .finally(() => setLoading(false));
  }, [scope, search, page, userUid, queryChar]);

  const handleSelectChar = (c: HanziChar) => {
    setSelected(c);
    setSearchParams({ char: c.char }, { replace: true });
  };

  const handlePracticeComplete = async (ch: string) => {
    if (!userUid) return;
    const res = await apiRequest<{ practicedCount: number; quizPassed: boolean; mastered: boolean }>(
      `/characters/${encodeURIComponent(ch)}/practice`,
      { method: 'POST', body: { passedQuiz: true, mastered: true } }
    );
    setSelected((prev) => (prev && prev.char === ch ? { ...prev, ...res } : prev));
    setData((prev) =>
      prev ? { ...prev, items: prev.items.map((item) => (item.char === ch ? { ...item, ...res } : item)) } : prev
    );
  };

  const handleToggleMastered = async () => {
    if (!selected) return;
    const signed = await ensureSignedIn();
    if (!signed) return;
    const targetChar = selected.char;
    const prevMastered = selected.mastered;
    const next = !prevMastered;
    setSelected((prev) => (prev && prev.char === targetChar ? { ...prev, mastered: next } : prev));
    setData((prev) =>
      prev
        ? { ...prev, items: prev.items.map((item) => (item.char === targetChar ? { ...item, mastered: next } : item)) }
        : prev
    );
    try {
      const res = await apiRequest<{ practicedCount: number; quizPassed: boolean; mastered: boolean }>(
        `/characters/${encodeURIComponent(targetChar)}/practice`,
        { method: 'POST', body: { mastered: next } }
      );
      setSelected((prev) => (prev && prev.char === targetChar ? { ...prev, ...res } : prev));
      setData((prev) =>
        prev
          ? { ...prev, items: prev.items.map((item) => (item.char === targetChar ? { ...item, ...res } : item)) }
          : prev
      );
    } catch {
      setSelected((prev) => (prev && prev.char === targetChar ? { ...prev, mastered: prevMastered } : prev));
      setData((prev) =>
        prev
          ? { ...prev, items: prev.items.map((item) => (item.char === targetChar ? { ...item, mastered: prevMastered } : item)) }
          : prev
      );
    }
  };

  const handleToggleBookmark = async () => {
    if (!selected) return;
    const signed = await ensureSignedIn();
    if (!signed) return;
    const res = await apiRequest<{ bookmarked: boolean }>('/bookmarks/toggle', {
      method: 'POST',
      body: { itemType: 'char', itemId: selected.char },
    });
    setSelected((prev) => (prev ? { ...prev, bookmarked: res.bookmarked } : prev));
    setData((prev) =>
      prev
        ? {
            ...prev,
            items: prev.items.map((item) =>
              item.char === selected.char ? { ...item, bookmarked: res.bookmarked } : item
            ),
          }
        : prev
    );
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Chữ Hán & Phòng tập viết chuẩn nét (HSK 1–4)</h1>
          <p className="page-subtitle">
            Trọn bộ <strong>1.096 chữ Hán nhận đọc HSK 1–4</strong> và <strong>400 chữ Hán bắt buộc viết tay</strong> (100 HSK 2, 150 HSK 3, 150 HSK 4) kèm mô phỏng thứ tự nét & bảng vẽ kiểm tra trực tiếp trên ô chữ 米字格.
          </p>
        </div>
      </div>

      <div className="chip-row" style={{ marginBottom: 14 }}>
        {(
          [
            ['read1', 'HSK 1 đọc (246)'],
            ['write2', 'HSK 2 viết (100)'],
            ['write3', 'HSK 3 viết (150)'],
            ['write4', 'HSK 4 viết (150)'],
            ['writeAll', 'Tất cả chữ viết (400)'],
            ['read4', 'HSK 4 nhận đọc (441)'],
            ['all', 'Toàn bộ HSK 1–4 (1.096)'],
          ] as const
        ).map(([val, lbl]) => (
          <button
            key={val}
            id={`char-scope-${val}`}
            type="button"
            className={`chip ${scope === val ? 'active' : ''}`}
            onClick={() => {
              setScope(val);
              setPage(1);
            }}
          >
            {lbl}
          </button>
        ))}
      </div>

      <div className="filter-bar">
        <div className="search-box" style={{ maxWidth: 420 }}>
          <Search size={17} />
          <input
            id="char-search-input"
            className="input"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Tìm chữ Hán, Pinyin, bộ thủ hoặc từ ghép..."
          />
        </div>
        <span className="text-muted" style={{ fontSize: '0.84rem' }}>
          Hiển thị <strong>{data?.pagination.total ?? 0}</strong> chữ · Chấm xanh góc trên = đã luyện thuộc
        </span>
      </div>

      <div className="chars-layout">
        <div>
          {loading ? (
            <div className="surface surface-pad text-muted">Đang tải danh sách chữ Hán...</div>
          ) : !data || data.items.length === 0 ? (
            <div className="surface surface-pad text-muted">Không có chữ Hán nào khớp tìm kiếm.</div>
          ) : (
            <>
              <div className="char-tile-grid">
                {data.items.map((c) => (
                  <button
                    key={c.char}
                    type="button"
                    className={`char-tile ${selected?.char === c.char ? 'selected' : ''} ${c.mastered ? 'mastered' : ''}`}
                    onClick={() => handleSelectChar(c)}
                    title={`${c.char} (${c.pinyin.join(', ')}) - ${c.strokeCount} nét`}
                  >
                    <span className="char-tile-glyph">{c.char}</span>
                    <span className="char-tile-py">{c.pinyin[0] || ''}</span>
                  </button>
                ))}
              </div>

              {data.pagination.totalPages > 1 && (
                <div className="pagination">
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    Trang trước
                  </button>
                  <span className="mono text-muted" style={{ fontSize: '0.84rem' }}>
                    Trang {data.pagination.page}/{data.pagination.totalPages}
                  </span>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={page >= data.pagination.totalPages}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    Trang tiếp
                  </button>
                </div>
              )}
            </>
          )}
        </div>

        {/* Sticky Stroke Writing Studio */}
        {selected && (
          <aside className="stroke-studio" aria-label="Phòng tập viết chữ Hán">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
              <div>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 6 }}>
                  <span className="badge badge-indigo">Nhận đọc HSK {selected.charLevel}</span>
                  {selected.writingLevel && (
                    <span className="badge badge-primary">
                      <PenTool size={11} /> Viết HSK {selected.writingLevel}
                    </span>
                  )}
                </div>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 10 }}>
                  <span className="hanzi-display" style={{ fontSize: '2.2rem' }}>{selected.char}</span>
                  <ToneText pinyin={selected.pinyin.join(' / ')} className="vocab-pinyin" />
                </div>
                <div className="text-subtle" style={{ fontSize: '0.82rem', marginTop: 2 }}>
                  Bộ thủ: <strong>{selected.radical || '—'}</strong> · <strong>{selected.strokeCount}</strong> nét
                  {selected.practicedCount > 0 ? ` · Đã tập ${selected.practicedCount} lần` : ''}
                </div>
              </div>

              <div style={{ display: 'flex', gap: 5 }}>
                <AudioButton text={selected.char} />
                <button
                  type="button"
                  className={`btn-icon ${selected.bookmarked ? 'active' : ''}`}
                  onClick={handleToggleBookmark}
                  title="Lưu chữ này"
                >
                  <Bookmark size={16} fill={selected.bookmarked ? 'currentColor' : 'none'} />
                </button>
              </div>
            </div>

            <HanziWriterPad char={selected.char} onQuizComplete={handlePracticeComplete} />

            <div style={{ display: 'flex', justifyContent: 'center', marginTop: 14 }}>
              <button
                id="char-master-btn"
                type="button"
                className={`chip ${selected.mastered ? 'active' : ''}`}
                onClick={handleToggleMastered}
              >
                <CheckCircle2 size={14} />
                <span>{selected.mastered ? 'Đã thuộc cách viết' : 'Đánh dấu đã viết thạo'}</span>
              </button>
            </div>

            {selected.words.length > 0 && (
              <div style={{ marginTop: 18, paddingTop: 14, borderTop: '1px solid var(--border-subtle)' }}>
                <div className="form-label" style={{ marginBottom: 8 }}>
                  Từ vựng HSK chứa chữ “{selected.char}”
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                  {selected.words.slice(0, 5).map((rw) => (
                    <div
                      key={rw.id}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 8,
                        fontSize: '0.85rem',
                        padding: '6px 9px',
                        borderRadius: 'var(--radius-sm)',
                        background: 'var(--bg-canvas)',
                      }}
                    >
                      <div>
                        <span className="hanzi" style={{ fontWeight: 600 }}>{rw.hanzi}</span>{' '}
                        <span className="text-muted">({rw.pinyin})</span>
                      </div>
                      <span className="text-secondary" style={{ textAlign: 'right', fontSize: '0.82rem' }}>
                        {rw.vi.split(';')[0]}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </aside>
        )}
      </div>
    </div>
  );
}
