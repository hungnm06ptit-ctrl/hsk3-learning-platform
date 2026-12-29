import { useEffect, useState } from 'react';
import { Search, LayoutGrid, List, Bookmark, CheckCircle2 } from 'lucide-react';
import { apiRequest } from '../api/client';
import type { VocabItem } from '../types';
import { useAuth } from '../context/AuthContext';
import { useLevel, type HskLevel } from '../context/LevelContext';
import { AudioButton } from '../components/AudioButton';
import { ToneText } from '../components/ToneText';
import { VocabDrawer } from '../components/VocabDrawer';
import { CHANGE_LABELS_VI, TOPIC_LABELS_VI } from '../utils/tones';

interface VocabResponse {
  items: VocabItem[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
}

type VocabLevelFilter = '1' | '2' | '3' | '4' | 'all';

export function VocabularyPage() {
  const { user } = useAuth();
  const userUid = user?.uid ?? null;
  const { activeLevel, setActiveLevel } = useLevel();
  const [level, setLevel] = useState<VocabLevelFilter>(String(activeLevel) as VocabLevelFilter);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [topic, setTopic] = useState('');
  const [change, setChange] = useState('');
  const [status, setStatus] = useState('');
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');
  const [page, setPage] = useState(1);

  const [topicsMeta, setTopicsMeta] = useState<Array<{ tag: string; count: number }>>([]);
  const [data, setData] = useState<VocabResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeWord, setActiveWord] = useState<VocabItem | null>(null);

  useEffect(() => {
    setLevel(String(activeLevel) as VocabLevelFilter);
    setTopic('');
    setPage(1);
  }, [activeLevel]);

  useEffect(() => {
    const t = window.setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 220);
    return () => window.clearTimeout(t);
  }, [search]);

  useEffect(() => {
    apiRequest<{ topics: Array<{ tag: string; count: number }> }>(`/vocabulary/meta/filters?level=${level}`)
      .then((res) => setTopicsMeta(res.topics))
      .catch(() => setTopicsMeta([]));
  }, [level]);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams({
      level,
      page: String(page),
      limit: '36',
    });
    if (debouncedSearch.trim()) params.set('search', debouncedSearch.trim());
    if (topic) params.set('topic', topic);
    if (change) params.set('change', change);
    if (status) params.set('status', status);

    apiRequest<VocabResponse>(`/vocabulary?${params.toString()}`)
      .then(setData)
      .finally(() => setLoading(false));
  }, [level, debouncedSearch, topic, change, status, page, userUid]);

  const handleUpdated = (upd: Partial<VocabItem> & { id: string }) => {
    setData((prev) =>
      prev
        ? { ...prev, items: prev.items.map((w) => (w.id === upd.id ? { ...w, ...upd } : w)) }
        : prev
    );
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Kho 2.000 Từ vựng HSK 1–4 (Chuẩn 3.0)</h1>
          <p className="page-subtitle">
            Tra cứu nhanh chữ Hán, Pinyin có dấu thanh, nghĩa tiếng Việt & tiếng Anh, câu ví dụ kèm phát âm và đối chiếu thay đổi từ HSK 2.0 sang HSK 3.0.
          </p>
        </div>
        <div className="chip-row">
          <button
            id="vocab-view-grid"
            type="button"
            className={`btn-icon ${viewMode === 'grid' ? 'active' : ''}`}
            onClick={() => setViewMode('grid')}
            title="Dạng thẻ"
          >
            <LayoutGrid size={17} />
          </button>
          <button
            id="vocab-view-table"
            type="button"
            className={`btn-icon ${viewMode === 'table' ? 'active' : ''}`}
            onClick={() => setViewMode('table')}
            title="Dạng bảng tra cứu"
          >
            <List size={17} />
          </button>
        </div>
      </div>

      {/* Level Switcher */}
      <div className="chip-row" style={{ marginBottom: 14 }}>
        {(
          [
            ['1', 'HSK 1 (300 từ)'],
            ['2', 'HSK 2 (200 từ)'],
            ['3', 'HSK 3 (500 từ)'],
            ['4', 'HSK 4 (1.000 từ)'],
            ['all', 'Tất cả HSK 1–4 (2.000 từ)'],
          ] as const
        ).map(([val, lbl]) => (
          <button
            key={val}
            id={`vocab-level-${val}`}
            type="button"
            className={`chip ${level === val ? 'active' : ''}`}
            onClick={() => {
              setLevel(val);
              setTopic('');
              setPage(1);
              if (val !== 'all') setActiveLevel(Number(val) as HskLevel);
            }}
          >
            {lbl}
          </button>
        ))}
      </div>

      {/* Search & Filter Toolbar */}
      <div className="filter-bar">
        <div className="search-box">
          <Search size={17} />
          <input
            id="vocab-search-input"
            className="input"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm theo chữ Hán, Pinyin (vd: gaotie), nghĩa Việt hoặc Anh..."
          />
        </div>

        <select
          id="vocab-topic-select"
          className="select"
          style={{ width: 'auto', minWidth: 180 }}
          value={topic}
          onChange={(e) => {
            setTopic(e.target.value);
            setPage(1);
          }}
        >
          <option value="">Tất cả chủ đề</option>
          {topicsMeta.map((t) => (
            <option key={t.tag} value={t.tag}>
              {TOPIC_LABELS_VI[t.tag] || t.tag} ({t.count})
            </option>
          ))}
        </select>

        <select
          id="vocab-change-select"
          className="select"
          style={{ width: 'auto', minWidth: 175 }}
          value={change}
          onChange={(e) => {
            setChange(e.target.value);
            setPage(1);
          }}
        >
          <option value="">Mọi nguồn HSK 2 → 3</option>
          <option value="new">Mới ở HSK 3.0</option>
          <option value="level_down">Hạ từ HSK 4–6</option>
          <option value="level_up">Nâng từ HSK 1–2</option>
          <option value="same">Giữ nguyên cấp</option>
        </select>

        {user && (
          <select
            id="vocab-status-select"
            className="select"
            style={{ width: 'auto', minWidth: 145 }}
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
          >
            <option value="">Mọi trạng thái</option>
            <option value="new">Chưa học</option>
            <option value="learning">Đang ôn</option>
            <option value="mastered">Đã thuộc</option>
          </select>
        )}
      </div>

      {/* Results count */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, fontSize: '0.84rem' }} className="text-muted">
        <span>
          Tìm thấy <strong>{data?.pagination.total ?? 0}</strong> từ vựng · Nhấn vào bất kỳ từ nào để xem ví dụ, bộ thủ & đánh dấu.
        </span>
        <span className="mono">
          Trang {data?.pagination.page ?? 1}/{data?.pagination.totalPages ?? 1}
        </span>
      </div>

      {loading ? (
        <div className="surface surface-pad text-muted">Đang tải danh sách từ vựng...</div>
      ) : !data || data.items.length === 0 ? (
        <div className="surface surface-pad" style={{ textAlign: 'center', padding: 40 }}>
          <p className="text-muted">Không có từ vựng nào khớp bộ lọc hiện tại.</p>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            style={{ marginTop: 12 }}
            onClick={() => {
              setSearch('');
              setTopic('');
              setChange('');
              setStatus('');
            }}
          >
            Xóa bộ lọc
          </button>
        </div>
      ) : viewMode === 'grid' ? (
        <div className="vocab-grid">
          {data.items.map((w) => {
            const changeInfo = CHANGE_LABELS_VI[w.change];
            return (
              <article key={w.id} className="vocab-card" onClick={() => setActiveWord(w)}>
                <div className="vocab-card-head">
                  <div>
                    <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
                      <span className="vocab-hanzi">{w.hanzi}</span>
                      <span className="mono text-subtle" style={{ fontSize: '0.73rem' }}>#{w.no}</span>
                    </div>
                    <ToneText pinyin={w.pinyin} className="vocab-pinyin" />
                  </div>
                  <AudioButton text={w.hanzi} />
                </div>

                <div className="vocab-vi">{w.vi}</div>

                {w.exampleZh && (
                  <div className="vocab-card-example">
                    <div className="vocab-example-row">
                      <span className="vocab-example-zh hanzi">{w.exampleZh}</span>
                      <AudioButton text={w.exampleZh} size="xs" />
                    </div>
                    {w.examplePinyin && (
                      <ToneText pinyin={w.examplePinyin} className="vocab-example-py" />
                    )}
                    {(w.exampleVi || w.exampleEn) && (
                      <div className="vocab-example-vi">{w.exampleVi || w.exampleEn}</div>
                    )}
                  </div>
                )}

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 'auto', paddingTop: 6 }}>
                  <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                    <span className="badge badge-neutral">HSK {w.level}</span>
                    {w.pos && <span className="badge badge-neutral">{w.pos}</span>}
                    {w.change === 'new' && changeInfo && (
                      <span className="badge badge-primary">Mới 3.0</span>
                    )}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    {w.status === 'mastered' && <CheckCircle2 size={15} style={{ color: 'var(--accent-jade)' }} />}
                    {w.bookmarked && <Bookmark size={14} style={{ color: 'var(--accent-primary)' }} fill="currentColor" />}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="vocab-table-wrap">
          <table className="vocab-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Chữ Hán</th>
                <th>Pinyin</th>
                <th>Từ loại</th>
                <th>Nghĩa &amp; Câu ví dụ</th>
                <th>Cấp / Nguồn</th>
                <th>Nghe</th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((w) => {
                const changeInfo = CHANGE_LABELS_VI[w.change];
                return (
                  <tr key={w.id} onClick={() => setActiveWord(w)}>
                    <td className="mono text-subtle">{w.no}</td>
                    <td>
                      <span className="hanzi-display" style={{ fontSize: '1.25rem' }}>{w.hanzi}</span>
                    </td>
                    <td>
                      <ToneText pinyin={w.pinyin} />
                    </td>
                    <td>
                      <span className="badge badge-neutral">{w.pos || '—'}</span>
                    </td>
                    <td>
                      <div style={{ fontWeight: 500 }}>{w.vi}</div>
                      {w.exampleZh && (
                        <div className="vocab-table-example">
                          <span className="hanzi">{w.exampleZh}</span>
                          {w.examplePinyin && (
                            <span className="vocab-table-example-py">
                              {' '}· <ToneText pinyin={w.examplePinyin} />
                            </span>
                          )}
                          {(w.exampleVi || w.exampleEn) && (
                            <div className="vocab-table-example-vi">{w.exampleVi || w.exampleEn}</div>
                          )}
                        </div>
                      )}
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                        <span className="badge badge-indigo">HSK {w.level}</span>
                        {w.change === 'new' && changeInfo && <span className="badge badge-primary">Mới 3.0</span>}
                      </div>
                    </td>
                    <td>
                      <AudioButton text={w.hanzi} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {data && data.pagination.totalPages > 1 && (
        <div className="pagination">
          <button
            id="vocab-prev-page"
            type="button"
            className="btn btn-secondary btn-sm"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            Trang trước
          </button>
          <span className="mono text-muted" style={{ fontSize: '0.86rem' }}>
            Trang {data.pagination.page} / {data.pagination.totalPages}
          </span>
          <button
            id="vocab-next-page"
            type="button"
            className="btn btn-secondary btn-sm"
            disabled={page >= data.pagination.totalPages}
            onClick={() => setPage((p) => p + 1)}
          >
            Trang tiếp
          </button>
        </div>
      )}

      <VocabDrawer word={activeWord} onClose={() => setActiveWord(null)} onUpdated={handleUpdated} />
    </div>
  );
}
