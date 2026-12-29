import { useEffect, useState } from 'react';
import { Search, CheckCircle2, Bookmark, BookOpen } from 'lucide-react';
import { apiRequest } from '../api/client';
import type { GrammarPoint } from '../types';
import { useAuth } from '../context/AuthContext';
import { formatLessonBadge, useLevel, type HskLevel } from '../context/LevelContext';
import { AudioButton } from '../components/AudioButton';
import { GrammarModal } from '../components/GrammarModal';

type GrammarLevelFilter = '1' | '2' | '3' | '4' | 'all';

export function GrammarPage() {
  const { user } = useAuth();
  const userUid = user?.uid ?? null;
  const { activeLevel, setActiveLevel } = useLevel();
  const [level, setLevel] = useState<GrammarLevelFilter>(String(activeLevel) as GrammarLevelFilter);
  const [category, setCategory] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');

  const [categories, setCategories] = useState<Array<{ category: string; count: number }>>([]);
  const [items, setItems] = useState<GrammarPoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeGrammar, setActiveGrammar] = useState<GrammarPoint | null>(null);

  useEffect(() => {
    setLevel(String(activeLevel) as GrammarLevelFilter);
    setCategory('');
  }, [activeLevel]);

  useEffect(() => {
    apiRequest<{ categories: Array<{ category: string; count: number }> }>(`/grammar/meta/categories?level=${level}`)
      .then((res) => setCategories(res.categories))
      .catch(() => setCategories([]));
  }, [level]);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams({ level });
    if (category) params.set('category', category);
    if (search.trim()) params.set('search', search.trim());
    if (status) params.set('status', status);

    apiRequest<{ items: GrammarPoint[]; total: number }>(`/grammar?${params.toString()}`)
      .then((res) => setItems(res.items))
      .finally(() => setLoading(false));
  }, [level, category, search, status, userUid]);

  const handleUpdated = (upd: Partial<GrammarPoint> & { id: string }) => {
    setItems((prev) => prev.map((g) => (g.id === upd.id ? { ...g, ...upd } : g)));
    setActiveGrammar((prev) => (prev && prev.id === upd.id ? { ...prev, ...upd } : prev));
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Hệ thống 286 Ngữ pháp HSK 1–4 (Chuẩn 3.0)</h1>
          <p className="page-subtitle">
            Trọn bộ <strong>48 điểm HSK 1</strong>, <strong>81 điểm HSK 2</strong>, <strong>81 điểm HSK 3</strong> và{' '}
            <strong>76 điểm HSK 4</strong> biên soạn từ giáo trình chuẩn HSK 3.0 kèm công thức, giải thích tiếng Việt, ví dụ phát âm và 286 bài tập vận dụng.
          </p>
        </div>
      </div>

      {/* Level Switcher */}
      <div className="chip-row" style={{ marginBottom: 14 }}>
        {(
          [
            ['1', 'HSK 1 (48 điểm)'],
            ['2', 'HSK 2 (81 điểm)'],
            ['3', 'HSK 3 (81 điểm)'],
            ['4', 'HSK 4 (76 điểm)'],
            ['all', 'Toàn bộ HSK 1–4 (286 điểm)'],
          ] as const
        ).map(([val, lbl]) => (
          <button
            key={val}
            id={`grammar-level-${val}`}
            type="button"
            className={`chip ${level === val ? 'active' : ''}`}
            onClick={() => {
              setLevel(val);
              setCategory('');
              if (val !== 'all') setActiveLevel(Number(val) as HskLevel);
            }}
          >
            {lbl}
          </button>
        ))}
      </div>

      {/* Search & Status */}
      <div className="filter-bar">
        <div className="search-box">
          <Search size={17} />
          <input
            id="grammar-search-input"
            className="input"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm theo mẫu câu (vd: 把, 被, 除了, 不仅...而且, 既然), mã 【四01】 hoặc tiếng Việt..."
          />
        </div>
        {user && (
          <select
            id="grammar-status-select"
            className="select"
            style={{ width: 'auto', minWidth: 165 }}
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            <option value="">Mọi tiến độ</option>
            <option value="new">Chưa học</option>
            <option value="studying">Đang học</option>
            <option value="mastered">Đã nắm vững</option>
          </select>
        )}
      </div>

      {/* Category Chips */}
      {categories.length > 0 && (
        <div className="chip-row" style={{ marginBottom: 18 }}>
          <button
            type="button"
            className={`chip ${category === '' ? 'active' : ''}`}
            onClick={() => setCategory('')}
          >
            Tất cả nhóm ({items.length})
          </button>
          {categories.map((c) => (
            <button
              key={c.category}
              type="button"
              className={`chip ${category === c.category ? 'active' : ''}`}
              onClick={() => setCategory(c.category)}
            >
              {c.category} ({c.count})
            </button>
          ))}
        </div>
      )}

      {loading ? (
        <div className="surface surface-pad text-muted">Đang tải danh sách điểm ngữ pháp...</div>
      ) : items.length === 0 ? (
        <div className="surface surface-pad" style={{ textAlign: 'center', padding: 40 }}>
          <p className="text-muted">Không tìm thấy điểm ngữ pháp phù hợp.</p>
        </div>
      ) : (
        <div className="grammar-list">
          {items.map((g) => (
            <article key={g.id} className="grammar-card" id={`grammar-card-${g.id}`}>
              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
                <div style={{ flex: 1, minWidth: 240 }}>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 7, alignItems: 'center' }}>
                    <span className="badge badge-primary">{g.code}</span>
                    <span className="badge badge-neutral">HSK {g.level}</span>
                    <span className="badge badge-indigo">{g.category}</span>
                    {g.lessonId && <span className="badge badge-neutral">{formatLessonBadge(g.lessonId)}</span>}
                    {g.status === 'mastered' && (
                      <span className="badge badge-jade">
                        <CheckCircle2 size={12} /> Đã nắm vững
                      </span>
                    )}
                    {g.bookmarked && <Bookmark size={14} style={{ color: 'var(--accent-primary)' }} fill="currentColor" />}
                  </div>
                  <h3>{g.title}</h3>
                </div>

                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setActiveGrammar(g)}
                >
                  <BookOpen size={14} />
                  <span>{g.exercise ? 'Chi tiết & Bài tập' : 'Xem chi tiết'}</span>
                </button>
              </div>

              {g.formula && <div className="grammar-formula">{g.formula}</div>}

              <p className="text-muted" style={{ fontSize: '0.9rem', marginTop: 10 }}>
                {g.explanationVi}
              </p>

              {g.examples[0] && (
                <div
                  className="example-box"
                  style={{ marginTop: 12, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}
                >
                  <div>
                    <div className="hanzi" style={{ fontWeight: 500, fontSize: '1.02rem' }}>
                      {g.examples[0].zh}
                    </div>
                    {(g.examples[0].pinyin || g.examples[0].en) && (
                      <div className="text-muted" style={{ fontSize: '0.83rem' }}>
                        {g.examples[0].pinyin} {g.examples[0].en ? `— ${g.examples[0].en}` : ''}
                      </div>
                    )}
                  </div>
                  <AudioButton text={g.examples[0].zh} />
                </div>
              )}
            </article>
          ))}
        </div>
      )}

      <GrammarModal grammar={activeGrammar} onClose={() => setActiveGrammar(null)} onUpdated={handleUpdated} />
    </div>
  );
}
