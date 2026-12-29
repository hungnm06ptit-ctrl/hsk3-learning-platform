import { useEffect, useRef, useState } from 'react';
import { Link, useParams, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Layers,
  ClipboardCheck,
  CheckCircle2,
  Bookmark,
  PenTool,
  BookOpenText,
} from 'lucide-react';
import { apiRequest } from '../api/client';
import type { GrammarPoint, HanziChar, LessonSummary, ReadingText, VocabItem } from '../types';
import { useAuth } from '../context/AuthContext';
import { useLevel, type HskLevel } from '../context/LevelContext';
import { AudioButton } from '../components/AudioButton';
import { ToneText } from '../components/ToneText';
import { VocabDrawer } from '../components/VocabDrawer';
import { GrammarModal } from '../components/GrammarModal';
import { HanziWriterPad } from '../components/HanziWriterPad';
import { ReadingPassagePanel } from '../components/ReadingPassagePanel';
import { CHANGE_LABELS_VI } from '../utils/tones';

interface LessonDetailResponse {
  lesson: LessonSummary;
  vocabulary: VocabItem[];
  grammar: GrammarPoint[];
  characters: HanziChar[];
  readingText: ReadingText | null;
  prevLesson: { id: number; level: number; order: number; slug: string; title: string } | null;
  nextLesson: { id: number; level: number; order: number; slug: string; title: string } | null;
}

export function LessonDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, ensureSignedIn } = useAuth();
  const userUid = user?.uid ?? null;
  const { setActiveLevel } = useLevel();

  const initialTab = searchParams.get('tab');
  const [data, setData] = useState<LessonDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const loadedSlugRef = useRef<string | null>(null);
  const [tab, setTab] = useState<'vocab' | 'grammar' | 'writing' | 'reading'>(() =>
    initialTab === 'reading' || initialTab === 'grammar' || initialTab === 'writing' ? initialTab : 'vocab'
  );
  const [activeVocab, setActiveVocab] = useState<VocabItem | null>(null);
  const [activeGrammar, setActiveGrammar] = useState<GrammarPoint | null>(null);
  const [selectedChar, setSelectedChar] = useState<HanziChar | null>(null);

  useEffect(() => {
    if (!slug) return;
    let cancelled = false;
    if (loadedSlugRef.current !== slug) {
      setLoading(true);
    }
    apiRequest<LessonDetailResponse>(`/lessons/${slug}`)
      .then((res) => {
        if (cancelled) return;
        loadedSlugRef.current = slug;
        setData(res);
        setSelectedChar((prev) =>
          prev && res.characters.some((c) => c.char === prev.char) ? prev : res.characters[0] || null
        );
        if ([1, 2, 3, 4].includes(res.lesson.level)) {
          setActiveLevel(res.lesson.level as HskLevel);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [slug, userUid, setActiveLevel]);

  if (loading || !data) {
    return <div className="surface surface-pad text-muted">Đang tải nội dung bài học...</div>;
  }

  const { lesson, vocabulary, grammar, characters, readingText, prevLesson, nextLesson } = data;
  const isLevel1 = lesson.level === 1;

  const handleVocabUpdated = (upd: Partial<VocabItem> & { id: string }) => {
    setData((prev) =>
      prev
        ? {
            ...prev,
            vocabulary: prev.vocabulary.map((w) => (w.id === upd.id ? { ...w, ...upd } : w)),
          }
        : prev
    );
  };

  const handleGrammarUpdated = (upd: Partial<GrammarPoint> & { id: string }) => {
    setData((prev) =>
      prev
        ? {
            ...prev,
            grammar: prev.grammar.map((g) => (g.id === upd.id ? { ...g, ...upd } : g)),
          }
        : prev
    );
  };

  const handleCharQuizComplete = async (ch: string) => {
    if (!userUid) return;
    const res = await apiRequest<{ practicedCount: number; quizPassed: boolean; mastered: boolean }>(
      `/characters/${encodeURIComponent(ch)}/practice`,
      { method: 'POST', body: { passedQuiz: true, mastered: true } }
    );
    setData((prev) =>
      prev
        ? {
            ...prev,
            characters: prev.characters.map((c) => (c.char === ch ? { ...c, ...res } : c)),
          }
        : prev
    );
    setSelectedChar((prev) => (prev && prev.char === ch ? { ...prev, ...res } : prev));
  };

  const handleQuickMasterVocab = async (e: React.MouseEvent, w: VocabItem) => {
    e.stopPropagation();
    const signed = await ensureSignedIn();
    if (!signed) return;
    const prevStatus = w.status;
    const nextStatus: VocabItem['status'] = prevStatus === 'mastered' ? 'learning' : 'mastered';
    // Optimistic update for instant, smooth tick feedback without jitter
    handleVocabUpdated({ id: w.id, status: nextStatus });
    try {
      await apiRequest(`/vocabulary/${w.id}/status`, { method: 'POST', body: { status: nextStatus } });
    } catch {
      handleVocabUpdated({ id: w.id, status: prevStatus });
    }
  };

  const masteredVocabCount = vocabulary.filter((v) => v.status === 'mastered').length;
  const masteredGrammarCount = grammar.filter((g) => g.status === 'mastered').length;
  const masteredCharsCount = characters.filter((c) => c.mastered).length;

  return (
    <div>
      <div style={{ marginBottom: 14 }}>
        <Link to="/lessons" className="btn btn-ghost btn-sm" style={{ paddingLeft: 0 }}>
          <ArrowLeft size={15} />
          <span>Quay lại lộ trình HSK {lesson.level}</span>
        </Link>
      </div>

      <div className="surface surface-pad" style={{ marginBottom: 22 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 16, alignItems: 'flex-start' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8, flexWrap: 'wrap' }}>
              <span className="lesson-num">
                HSK {lesson.level} · BÀI {String(lesson.order).padStart(2, '0')}
              </span>
              <span className="text-muted" style={{ fontSize: '0.84rem' }}>{lesson.unit}</span>
              <span className="lesson-zh">· {lesson.titleZh}</span>
            </div>
            <h1>{lesson.title}</h1>
            <p className="page-subtitle">{lesson.description}</p>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {readingText && (
              <button
                id="lesson-open-reading-btn"
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setTab('reading')}
              >
                <BookOpenText size={15} />
                <span>Đọc bài khóa</span>
              </button>
            )}
            <button
              id="lesson-flashcards-btn"
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => navigate(`/flashcards?level=${lesson.level}&lesson=${lesson.id}`)}
            >
              <Layers size={15} />
              <span>Flashcard bài này</span>
            </button>
            <button
              id="lesson-quiz-btn"
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => navigate(`/practice?mode=lesson_test&level=${lesson.level}&lesson=${lesson.id}`)}
            >
              <ClipboardCheck size={15} />
              <span>Kiểm tra cuối bài (12 câu)</span>
            </button>
          </div>
        </div>
      </div>

      <div className="tab-bar" role="tablist">
        <button
          id="lesson-tab-vocab"
          type="button"
          className={`tab-btn ${tab === 'vocab' ? 'active' : ''}`}
          onClick={() => setTab('vocab')}
        >
          Từ vựng ({masteredVocabCount}/{vocabulary.length})
        </button>
        <button
          id="lesson-tab-grammar"
          type="button"
          className={`tab-btn ${tab === 'grammar' ? 'active' : ''}`}
          onClick={() => setTab('grammar')}
        >
          Ngữ pháp ({masteredGrammarCount}/{grammar.length})
        </button>
        <button
          id="lesson-tab-writing"
          type="button"
          className={`tab-btn ${tab === 'writing' ? 'active' : ''}`}
          onClick={() => setTab('writing')}
        >
          {isLevel1 ? 'Chữ Hán nhận đọc' : 'Chữ Hán tập viết'} ({masteredCharsCount}/{characters.length})
        </button>
        {readingText && (
          <button
            id="lesson-tab-reading"
            type="button"
            className={`tab-btn ${tab === 'reading' ? 'active' : ''}`}
            onClick={() => setTab('reading')}
          >
            Bài khóa ({readingText.paragraphs.length} đoạn)
          </button>
        )}
      </div>

      {tab === 'vocab' && (
        <div className="vocab-grid">
          {vocabulary.map((w) => {
            const changeInfo = CHANGE_LABELS_VI[w.change];
            return (
              <article key={w.id} className="vocab-card" onClick={() => setActiveVocab(w)}>
                <div className="vocab-card-head">
                  <div>
                    <div className="vocab-hanzi">{w.hanzi}</div>
                    <ToneText pinyin={w.pinyin} className="vocab-pinyin" />
                  </div>
                  <div style={{ display: 'flex', gap: 5 }}>
                    <AudioButton text={w.hanzi} />
                    <button
                      type="button"
                      className={`btn-icon ${w.status === 'mastered' ? 'active' : ''}`}
                      onClick={(e) => handleQuickMasterVocab(e, w)}
                      title={w.status === 'mastered' ? 'Đã thuộc' : 'Đánh dấu đã thuộc'}
                    >
                      <CheckCircle2 size={16} />
                    </button>
                  </div>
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
                  <div style={{ display: 'flex', gap: 5 }}>
                    {w.pos && <span className="badge badge-neutral">{w.pos}</span>}
                    {w.change === 'new' && changeInfo && (
                      <span className="badge badge-primary">Mới 3.0</span>
                    )}
                  </div>
                  {w.bookmarked && <Bookmark size={14} style={{ color: 'var(--accent-primary)' }} fill="currentColor" />}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {tab === 'grammar' && (
        <div className="grammar-list">
          {grammar.map((g) => (
            <article key={g.id} className="grammar-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
                <div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 6 }}>
                    <span className="badge badge-primary">{g.code}</span>
                    <span className="badge badge-indigo">{g.category}</span>
                    {g.status === 'mastered' && <span className="badge badge-jade">Đã nắm vững</span>}
                  </div>
                  <h3>{g.title}</h3>
                </div>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => setActiveGrammar(g)}>
                  Học chi tiết & Bài tập
                </button>
              </div>
              {g.formula && <div className="grammar-formula">{g.formula}</div>}
              <p className="text-muted" style={{ fontSize: '0.9rem', marginTop: 10 }}>
                {g.explanationVi}
              </p>
              {g.examples[0] && (
                <div className="example-box" style={{ marginTop: 12, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <div className="hanzi" style={{ fontWeight: 500 }}>{g.examples[0].zh}</div>
                    <div className="text-muted" style={{ fontSize: '0.82rem' }}>{g.examples[0].pinyin} — {g.examples[0].en}</div>
                  </div>
                  <AudioButton text={g.examples[0].zh} />
                </div>
              )}
            </article>
          ))}
        </div>
      )}

      {tab === 'writing' && (
        <div className="chars-layout">
          <div>
            <p className="text-muted" style={{ fontSize: '0.88rem', marginBottom: 14 }}>
              {isLevel1
                ? `Chọn từng chữ Hán nhận đọc của HSK 1 · Bài ${lesson.order} để xem thứ tự nét và tập viết làm quen ngay bên phải.`
                : `Chọn từng chữ Hán bắt buộc viết tay của HSK ${lesson.level} · Bài ${lesson.order} để xem thứ tự nét và tự viết kiểm tra ngay bên phải.`}
            </p>
            <div className="char-tile-grid">
              {characters.map((c) => (
                <button
                  key={c.char}
                  type="button"
                  className={`char-tile ${selectedChar?.char === c.char ? 'selected' : ''} ${c.mastered ? 'mastered' : ''}`}
                  onClick={() => setSelectedChar(c)}
                >
                  <span className="char-tile-glyph">{c.char}</span>
                  <span className="char-tile-py">{c.pinyin[0] || ''}</span>
                </button>
              ))}
            </div>
          </div>

          {selectedChar && (
            <div className="stroke-studio">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <span className={`badge ${isLevel1 ? 'badge-indigo' : 'badge-primary'}`}>
                    <PenTool size={11} />{' '}
                    {isLevel1 ? 'Chữ nhận đọc HSK 1' : `Bắt buộc viết HSK ${lesson.level}`}
                  </span>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, marginTop: 6 }}>
                    <span className="hanzi-display" style={{ fontSize: '2rem' }}>{selectedChar.char}</span>
                    <ToneText pinyin={selectedChar.pinyin.join(' / ')} />
                  </div>
                  <div className="text-subtle" style={{ fontSize: '0.82rem' }}>
                    Bộ thủ: {selectedChar.radical} · {selectedChar.strokeCount} nét
                  </div>
                </div>
                <AudioButton text={selectedChar.char} />
              </div>

              <HanziWriterPad char={selectedChar.char} onQuizComplete={handleCharQuizComplete} />

              {selectedChar.words.length > 0 && (
                <div style={{ marginTop: 16, paddingTop: 14, borderTop: '1px solid var(--border-subtle)' }}>
                  <div className="form-label" style={{ marginBottom: 8 }}>Từ vựng chứa chữ “{selectedChar.char}”</div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {selectedChar.words.slice(0, 4).map((rw) => (
                      <div key={rw.id} style={{ fontSize: '0.85rem', display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                        <span className="hanzi" style={{ fontWeight: 600 }}>
                          {rw.hanzi} <span className="text-muted" style={{ fontWeight: 400 }}>({rw.pinyin})</span>
                        </span>
                        <span className="text-muted" style={{ textAlign: 'right' }}>{rw.vi.split(';')[0]}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {tab === 'reading' && readingText && (
        <ReadingPassagePanel
          readingText={readingText}
          lessonVocab={vocabulary}
          onSelectVocab={setActiveVocab}
        />
      )}

      {/* Prev / Next lesson navigation */}
      <div className="pagination" style={{ marginTop: 32, paddingTop: 20, borderTop: '1px solid var(--border-subtle)' }}>
        {prevLesson ? (
          <Link to={`/lessons/${prevLesson.slug}`} className="btn btn-secondary">
            <ArrowLeft size={15} />
            <span>Bài {prevLesson.order}: {prevLesson.title}</span>
          </Link>
        ) : (
          <div />
        )}
        {nextLesson && (
          <Link to={`/lessons/${nextLesson.slug}`} className="btn btn-primary">
            <span>Bài {nextLesson.order}: {nextLesson.title}</span>
            <ArrowRight size={15} />
          </Link>
        )}
      </div>

      <VocabDrawer word={activeVocab} onClose={() => setActiveVocab(null)} onUpdated={handleVocabUpdated} />
      <GrammarModal grammar={activeGrammar} onClose={() => setActiveGrammar(null)} onUpdated={handleGrammarUpdated} />
    </div>
  );
}
