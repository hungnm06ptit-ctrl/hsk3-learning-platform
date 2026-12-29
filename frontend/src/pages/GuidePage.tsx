import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  AlertTriangle,
  Award,
  BookOpen,
  Calendar,
  CheckCircle2,
  CheckSquare,
  Clock,
  Compass,
  Flame,
  GraduationCap,
  Lightbulb,
  ListChecks,
  RotateCcw,
  Square,
  Target,
} from 'lucide-react';
import { HSK_LEVELS, useLevel, type HskLevel } from '../context/LevelContext';
import {
  FIVE_STEP_LESSON_CYCLE,
  FOUNDATION_STEPS,
  FOUR_WEEK_EXAM_SPRINT,
  LEVEL_GUIDES,
  WEEKLY_TEMPLATE,
} from '../data/studyGuideData';

type GuideTab = 'roadmap' | 'method' | 'schedule';
type DailyPace = 30 | 60 | 90 | 120;

const PACE_OPTIONS: Array<{ minutes: DailyPace; label: string; desc: string }> = [
  { minutes: 30, label: '30p / ngày', desc: 'Bận rộn · duy trì đều' },
  { minutes: 60, label: '60p / ngày', desc: 'Tiêu chuẩn · khuyến nghị' },
  { minutes: 90, label: '90p / ngày', desc: 'Tăng tốc · luyện thi' },
  { minutes: 120, label: '120p / ngày', desc: 'Cấp tốc · ôn chuyên sâu' },
];

const CHECKLIST_STORAGE_KEY = 'hsk_guide_checklist_v1';
const PACE_STORAGE_KEY = 'hsk_guide_pace_v1';

function formatDurationEstimate(totalHours: number, dailyMinutes: number): string {
  const hoursPerWeek = (dailyMinutes / 60) * 7;
  const weeks = Math.max(1, Math.round(totalHours / hoursPerWeek));
  if (weeks < 8) {
    return `~${weeks} tuần`;
  }
  const months = (weeks / 4.3).toFixed(1).replace(/\.0$/, '');
  return `~${weeks} tuần (${months} tháng)`;
}

function formatPhaseWeeks(baseHours: number, dailyMinutes: number): string {
  const hoursPerWeek = (dailyMinutes / 60) * 7;
  const weeks = baseHours / hoursPerWeek;
  if (weeks < 1.5) return '~1 tuần';
  const rounded = Math.round(weeks * 2) / 2;
  return `~${Number.isInteger(rounded) ? rounded : rounded.toFixed(1)} tuần`;
}

function loadChecklistState(): Record<string, boolean> {
  try {
    const raw = localStorage.getItem(CHECKLIST_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (parsed && typeof parsed === 'object') {
      return parsed as Record<string, boolean>;
    }
    return {};
  } catch {
    return {};
  }
}

function loadPaceState(): DailyPace {
  try {
    const raw = Number(localStorage.getItem(PACE_STORAGE_KEY));
    if (raw === 30 || raw === 60 || raw === 90 || raw === 120) {
      return raw;
    }
    return 60;
  } catch {
    return 60;
  }
}

export function GuidePage() {
  const { activeLevel, setActiveLevel } = useLevel();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState<GuideTab>('roadmap');
  const [dailyPace, setDailyPace] = useState<DailyPace>(loadPaceState);
  const [checkedMap, setCheckedMap] = useState<Record<string, boolean>>(loadChecklistState);

  const guide = LEVEL_GUIDES[activeLevel];

  useEffect(() => {
    try {
      localStorage.setItem(PACE_STORAGE_KEY, String(dailyPace));
    } catch {
      // Ignore storage quota errors
    }
  }, [dailyPace]);

  useEffect(() => {
    try {
      localStorage.setItem(CHECKLIST_STORAGE_KEY, JSON.stringify(checkedMap));
    } catch {
      // Ignore storage quota errors
    }
  }, [checkedMap]);

  const toggleChecklistItem = (id: string) => {
    setCheckedMap((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const resetLevelChecklist = () => {
    setCheckedMap((prev) => {
      const next = { ...prev };
      for (const item of guide.readinessChecklist) {
        delete next[item.id];
      }
      return next;
    });
  };

  const handleActionNavigate = (to: string, targetLevel?: HskLevel) => {
    if (targetLevel) {
      setActiveLevel(targetLevel);
    }
    navigate(to);
  };

  const totalJourneyHours = HSK_LEVELS.reduce((sum, lv) => sum + LEVEL_GUIDES[lv].totalStudyHours, 0);
  const checkedCount = guide.readinessChecklist.filter((item) => checkedMap[item.id]).length;
  const checklistPct = Math.round((checkedCount / Math.max(1, guide.readinessChecklist.length)) * 100);

  const vocabMins = Math.round((dailyPace * guide.dailyRatio.vocabSrs) / 100);
  const grammarMins = Math.round((dailyPace * guide.dailyRatio.grammar) / 100);
  const charsMins = Math.round((dailyPace * guide.dailyRatio.charsWriting) / 100);
  const readingMins = Math.max(5, dailyPace - vocabMins - grammarMins - charsMins);

  return (
    <div className="guide-root">
      {/* Compact Hero + Interactive Daily Pace Planner */}
      <section className="surface surface-pad guide-hero">
        <div className="guide-hero-top">
          <div>
            <div className="hero-eyebrow">
              <GraduationCap size={14} style={{ display: 'inline', verticalAlign: '-2px', marginRight: 6 }} />
              Cẩm nang tự học chuẩn HSK 3.0 (2025–2026)
            </div>
            <h1 className="page-title" style={{ marginBottom: 8 }}>
              Hướng dẫn cách học &amp; Lộ trình chi tiết HSK 1–4
            </h1>
            <p className="page-subtitle" style={{ maxWidth: 680 }}>
              Hướng dẫn từng bước từ con số 0 đến khi đủ sức chinh phục HSK 4 (3.0): cách học Pinyin &amp; bộ thủ, quy
              trình 5 bước trên mỗi bài học, lộ trình 4 giai đoạn riêng cho từng cấp độ, mẹo phòng thi và kế hoạch nước
              rút 4 tuần.
            </p>
          </div>

          <div className="guide-pace-box">
            <div className="guide-pace-header">
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 600, fontSize: '0.88rem' }}>
                <Clock size={15} style={{ color: 'var(--accent-primary)' }} />
                Quỹ thời gian học mỗi ngày của bạn
              </span>
              <span className="badge badge-primary">
                0 → HSK 4: {formatDurationEstimate(totalJourneyHours, dailyPace)}
              </span>
            </div>
            <div className="guide-pace-pills" role="group" aria-label="Chọn thời lượng học mỗi ngày">
              {PACE_OPTIONS.map((opt) => (
                <button
                  key={opt.minutes}
                  id={`guide-pace-${opt.minutes}`}
                  type="button"
                  className={`guide-pace-btn ${dailyPace === opt.minutes ? 'active' : ''}`}
                  onClick={() => setDailyPace(opt.minutes)}
                  aria-pressed={dailyPace === opt.minutes}
                >
                  <span className="guide-pace-val">{opt.label}</span>
                  <span className="guide-pace-sub">{opt.desc}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* 4-Level Quick Comparison Strip */}
        <div className="guide-journey-grid" aria-label="Tổng quan thời gian và khối lượng từng cấp HSK 1 đến 4">
          {HSK_LEVELS.map((lv) => {
            const item = LEVEL_GUIDES[lv];
            const isSelected = activeLevel === lv;
            return (
              <button
                key={lv}
                id={`guide-level-card-${lv}`}
                type="button"
                className={`guide-journey-card ${isSelected ? 'active' : ''}`}
                onClick={() => {
                  setActiveLevel(lv);
                  setActiveTab('roadmap');
                }}
              >
                <div className="guide-journey-head">
                  <span className="guide-journey-lv">HSK {lv}</span>
                  <span className={`badge ${isSelected ? 'badge-primary' : 'badge-neutral'}`}>
                    {formatDurationEstimate(item.totalStudyHours, dailyPace)}
                  </span>
                </div>
                <div className="guide-journey-tagline">{item.badge}</div>
                <div className="guide-journey-meta">
                  <span>{item.stats.lessons} bài</span>
                  <span>·</span>
                  <span>{item.stats.cumulativeVocab.toLocaleString()} từ tích lũy</span>
                  <span>·</span>
                  <span>{item.stats.grammar} ngữ pháp</span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Main Section Tabs */}
      <div className="guide-tabs" role="tablist" aria-label="Chuyên mục hướng dẫn học">
        <button
          id="guide-tab-roadmap"
          type="button"
          role="tab"
          aria-selected={activeTab === 'roadmap'}
          className={`guide-tab-btn ${activeTab === 'roadmap' ? 'active' : ''}`}
          onClick={() => setActiveTab('roadmap')}
        >
          <Compass size={16} />
          <span>Lộ trình chi tiết HSK {activeLevel}</span>
        </button>
        <button
          id="guide-tab-method"
          type="button"
          role="tab"
          aria-selected={activeTab === 'method'}
          className={`guide-tab-btn ${activeTab === 'method' ? 'active' : ''}`}
          onClick={() => setActiveTab('method')}
        >
          <BookOpen size={16} />
          <span>Nền tảng 0 → HSK 1 &amp; Quy trình 5 bước</span>
        </button>
        <button
          id="guide-tab-schedule"
          type="button"
          role="tab"
          aria-selected={activeTab === 'schedule'}
          className={`guide-tab-btn ${activeTab === 'schedule' ? 'active' : ''}`}
          onClick={() => setActiveTab('schedule')}
        >
          <Calendar size={16} />
          <span>Lịch tuần &amp; Nước rút 4 tuần</span>
        </button>
      </div>

      {/* TAB 1: DETAILED LEVEL ROADMAP (HSK 1-4) */}
      {activeTab === 'roadmap' && (
        <div className="guide-section-stack">
          {/* Level Overview & Official CTI Specs */}
          <section className="surface surface-pad">
            <div className="guide-level-banner">
              <div>
                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                  <span className="badge badge-primary">HSK {guide.level} · Chuẩn 3.0</span>
                  <span className="badge badge-jade">{guide.badge}</span>
                  <span className="badge badge-ochre">
                    Ước tính: {formatDurationEstimate(guide.totalStudyHours, dailyPace)} ({guide.totalStudyHours} giờ
                    học)
                  </span>
                </div>
                <h2 style={{ fontSize: '1.35rem', marginBottom: 6 }}>{guide.tagline}</h2>
                <p className="text-muted" style={{ fontSize: '0.93rem', lineHeight: 1.65 }}>
                  <strong>Đầu ra mục tiêu:</strong> {guide.targetOutcome}
                </p>
              </div>
              <div className="guide-level-actions">
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => handleActionNavigate('/lessons', guide.level)}
                >
                  <BookOpen size={15} />
                  <span>Vào học HSK {guide.level}</span>
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => handleActionNavigate('/exams', guide.level)}
                >
                  <Award size={15} />
                  <span>Xem đề thi HSK {guide.level}</span>
                </button>
              </div>
            </div>

            {/* Official Exam & Curriculum Specs Grid */}
            <div className="guide-specs-grid">
              <div className="guide-spec-item">
                <span className="guide-spec-label">Từ vựng &amp; Giáo trình</span>
                <strong className="guide-spec-val">
                  +{guide.stats.newVocab} từ mới (tích lũy {guide.stats.cumulativeVocab.toLocaleString()}) ·{' '}
                  {guide.stats.lessons} bài · {guide.stats.grammar} ngữ pháp
                </strong>
              </div>
              <div className="guide-spec-item">
                <span className="guide-spec-label">Yêu cầu Chữ Hán &amp; Viết tay</span>
                <strong className="guide-spec-val">{guide.stats.charsSpec}</strong>
              </div>
              <div className="guide-spec-item">
                <span className="guide-spec-label">Cấu trúc đề thi viết &amp; Điểm đạt</span>
                <strong className="guide-spec-val">
                  {guide.stats.examFormat} · <span style={{ color: 'var(--accent-jade)' }}>{guide.stats.passMark}</span>
                </strong>
              </div>
              <div className="guide-spec-item">
                <span className="guide-spec-label">Quy định Pinyin &amp; Bài thi Nói</span>
                <strong className="guide-spec-val">
                  {guide.stats.pinyinRule} · {guide.stats.speakingRule}
                </strong>
              </div>
            </div>

            {/* Daily Minute Allocation Bar */}
            <div className="guide-ratio-card">
              <div className="guide-ratio-head">
                <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>
                  Phân bổ chuẩn cho {dailyPace} phút/ngày ở HSK {guide.level}
                </span>
                <span className="text-muted" style={{ fontSize: '0.82rem' }}>
                  Tự động tính theo mức thời gian bạn chọn phía trên
                </span>
              </div>
              <div className="guide-ratio-bar" aria-hidden="true">
                <div
                  className="guide-ratio-seg seg-vocab"
                  style={{ width: `${guide.dailyRatio.vocabSrs}%` }}
                  title={`Từ vựng & SRS: ${vocabMins} phút`}
                />
                <div
                  className="guide-ratio-seg seg-grammar"
                  style={{ width: `${guide.dailyRatio.grammar}%` }}
                  title={`Ngữ pháp: ${grammarMins} phút`}
                />
                <div
                  className="guide-ratio-seg seg-chars"
                  style={{ width: `${guide.dailyRatio.charsWriting}%` }}
                  title={`Chữ Hán & Viết: ${charsMins} phút`}
                />
                <div
                  className="guide-ratio-seg seg-reading"
                  style={{ width: `${guide.dailyRatio.readingListening}%` }}
                  title={`Bài khóa & Nghe/Nói: ${readingMins} phút`}
                />
              </div>
              <div className="guide-ratio-legend">
                <span className="guide-legend-item">
                  <i className="guide-dot seg-vocab" />
                  Từ vựng &amp; SRS: <strong>{vocabMins}p</strong> ({guide.dailyRatio.vocabSrs}%)
                </span>
                <span className="guide-legend-item">
                  <i className="guide-dot seg-grammar" />
                  Ngữ pháp: <strong>{grammarMins}p</strong> ({guide.dailyRatio.grammar}%)
                </span>
                <span className="guide-legend-item">
                  <i className="guide-dot seg-chars" />
                  Chữ Hán &amp; Viết: <strong>{charsMins}p</strong> ({guide.dailyRatio.charsWriting}%)
                </span>
                <span className="guide-legend-item">
                  <i className="guide-dot seg-reading" />
                  Bài khóa, Nghe &amp; Nói: <strong>{readingMins}p</strong> ({guide.dailyRatio.readingListening}%)
                </span>
              </div>
            </div>
          </section>

          {/* 4 Detailed Phases */}
          <section className="surface surface-pad">
            <div className="section-head" style={{ marginBottom: 18 }}>
              <div>
                <h2 className="section-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Target size={19} style={{ color: 'var(--accent-primary)' }} />
                  Quá trình học HSK {guide.level} theo 4 giai đoạn
                </h2>
                <p className="text-muted" style={{ fontSize: '0.88rem', marginTop: 4 }}>
                  Học cuốn chiếu từng giai đoạn — hoàn thành chắc mục tiêu bài học và kiểm tra trước khi sang chặng mới.
                </p>
              </div>
            </div>

            <div className="guide-phases-list">
              {guide.phases.map((phase, idx) => (
                <article key={phase.code} className="guide-phase-card">
                  <div className="guide-phase-rail">
                    <div className="guide-phase-num">{idx + 1}</div>
                    {idx < guide.phases.length - 1 && <div className="guide-phase-line" />}
                  </div>

                  <div className="guide-phase-body">
                    <div className="guide-phase-header">
                      <div>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center', marginBottom: 4 }}>
                          <span className="badge badge-primary">{phase.code}</span>
                          <span className="badge badge-neutral">{phase.lessonsRange}</span>
                          <span className="badge badge-jade">
                            {formatPhaseWeeks(phase.baseHours, dailyPace)} ({phase.baseHours} giờ)
                          </span>
                        </div>
                        <h3 style={{ fontSize: '1.08rem', fontWeight: 700 }}>{phase.title}</h3>
                      </div>

                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => handleActionNavigate(phase.ctaTo, guide.level)}
                      >
                        <span>{phase.ctaLabel}</span>
                        <ArrowRight size={14} />
                      </button>
                    </div>

                    <div className="guide-phase-cols">
                      <div className="guide-phase-col">
                        <div className="guide-col-label">Trọng tâm kiến thức</div>
                        <ul className="guide-bullet-list">
                          {phase.focus.map((point) => (
                            <li key={point}>{point}</li>
                          ))}
                        </ul>
                      </div>
                      <div className="guide-phase-col">
                        <div className="guide-col-label">Việc cần làm trên web</div>
                        <ul className="guide-bullet-list practice">
                          {phase.practiceTasks.map((task) => (
                            <li key={task}>{task}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </section>

          {/* Skill-by-Skill Exam Strategies */}
          <section className="surface surface-pad">
            <div className="section-head" style={{ marginBottom: 16 }}>
              <div>
                <h2 className="section-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Flame size={19} style={{ color: 'var(--accent-ochre)' }} />
                  Cách luyện &amp; Chiến thuật phòng thi từng kỹ năng HSK {guide.level}
                </h2>
                <p className="text-muted" style={{ fontSize: '0.88rem', marginTop: 4 }}>
                  Bám sát cấu trúc kỳ thi HSK 3.0 mới nhất (áp dụng chính thức từ 12/2026) và kinh nghiệm thực chiến.
                </p>
              </div>
            </div>

            <div className="guide-skills-grid">
              {guide.skillStrategies.map((st) => (
                <article key={st.skill} className="guide-skill-card">
                  <div className="guide-skill-head">
                    <h3 style={{ fontSize: '1rem', fontWeight: 700 }}>{st.skill}</h3>
                    <span className="guide-skill-spec">{st.examSpec}</span>
                  </div>
                  <ul className="guide-bullet-list" style={{ marginBottom: 12 }}>
                    {st.method.map((m) => (
                      <li key={m}>{m}</li>
                    ))}
                  </ul>
                  <div className="guide-tip-box">
                    <Lightbulb size={15} style={{ color: 'var(--accent-ochre)', flexShrink: 0, marginTop: 2 }} />
                    <div>
                      <strong>Mẹo phòng thi:</strong> {st.examRoomTip}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </section>

          {/* Common Vietnamese-Learner Pitfalls */}
          <section className="surface surface-pad">
            <div className="section-head" style={{ marginBottom: 16 }}>
              <div>
                <h2 className="section-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <AlertTriangle size={19} style={{ color: 'var(--danger)' }} />
                  Lỗi sai kinh điển của người Việt ở HSK {guide.level} &amp; Cách tránh
                </h2>
              </div>
            </div>

            <div className="guide-pitfalls-grid">
              {guide.pitfalls.map((p) => (
                <article key={p.mistake} className="guide-pitfall-card">
                  <div className="guide-pitfall-title">{p.mistake}</div>
                  <div className="guide-pitfall-wrong">
                    <span className="guide-tag-wrong">Hay sai</span>
                    <span>{p.example}</span>
                  </div>
                  <div className="guide-pitfall-fix">
                    <span className="guide-tag-fix">Cách sửa</span>
                    <span>{p.fix}</span>
                  </div>
                </article>
              ))}
            </div>
          </section>

          {/* Interactive Readiness Checklist */}
          <section className="surface surface-pad">
            <div className="guide-checklist-head">
              <div>
                <h2 className="section-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <ListChecks size={19} style={{ color: 'var(--accent-jade)' }} />
                  Checklist tự đánh giá: Bạn đã sẵn sàng thi HSK {guide.level} chưa?
                </h2>
                <p className="text-muted" style={{ fontSize: '0.86rem', marginTop: 4 }}>
                  Tích vào các mục bạn đã làm được (tự động lưu trên trình duyệt của bạn). Đạt từ 5/6 mục trở lên là đủ
                  tự tin đăng ký thi hoặc chuyển lên cấp tiếp theo!
                </p>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span className="badge badge-jade mono">
                  {checkedCount}/{guide.readinessChecklist.length} ({checklistPct}%)
                </span>
                {checkedCount > 0 && (
                  <button type="button" className="btn btn-ghost btn-sm" onClick={resetLevelChecklist}>
                    <RotateCcw size={14} />
                    <span>Đặt lại</span>
                  </button>
                )}
              </div>
            </div>

            <div className="progress-track" style={{ margin: '14px 0 18px' }}>
              <div className="progress-fill" style={{ width: `${checklistPct}%` }} />
            </div>

            <div className="guide-checklist-items">
              {guide.readinessChecklist.map((item) => {
                const checked = Boolean(checkedMap[item.id]);
                return (
                  <button
                    key={item.id}
                    type="button"
                    className={`guide-check-row ${checked ? 'checked' : ''}`}
                    onClick={() => toggleChecklistItem(item.id)}
                    aria-pressed={checked}
                  >
                    {checked ? (
                      <CheckSquare size={18} style={{ color: 'var(--accent-jade)', flexShrink: 0 }} />
                    ) : (
                      <Square size={18} style={{ color: 'var(--ink-muted)', flexShrink: 0 }} />
                    )}
                    <span>{item.text}</span>
                  </button>
                );
              })}
            </div>

            {guide.level < 4 && (
              <div className="guide-next-level-banner">
                <div>
                  <strong>Xong HSK {guide.level}?</strong> Chuyển sang xem lộ trình tiếp theo để chuẩn bị bước nhảy lên{' '}
                  <strong>HSK {guide.level + 1}</strong>.
                </div>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => setActiveLevel((guide.level + 1) as HskLevel)}
                >
                  <span>Xem lộ trình HSK {guide.level + 1}</span>
                  <ArrowRight size={14} />
                </button>
              </div>
            )}
          </section>
        </div>
      )}

      {/* TAB 2: FOUNDATION (0 -> HSK 1) & 5-STEP LESSON CYCLE */}
      {activeTab === 'method' && (
        <div className="guide-section-stack">
          <section className="surface surface-pad">
            <div className="section-head" style={{ marginBottom: 16 }}>
              <div>
                <span className="badge badge-ochre" style={{ marginBottom: 6 }}>
                  Giai đoạn 0 · Dành cho người mới bắt đầu từ con số 0
                </span>
                <h2 className="section-title">10 ngày vàng xây nền tảng trước khi vào HSK 1</h2>
                <p className="text-muted" style={{ fontSize: '0.88rem', marginTop: 4 }}>
                  Bỏ ra đúng 10 ngày chuẩn hóa phát âm Pinyin và hiểu logic bộ thủ sẽ giúp tốc độ học từ vựng HSK 1–4
                  nhanh gấp đôi và không bị mất gốc nghe về sau.
                </p>
              </div>
            </div>

            <div className="guide-foundation-grid">
              {FOUNDATION_STEPS.map((block) => (
                <article key={block.title} className="guide-foundation-card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
                    <h3 style={{ fontSize: '1.05rem', fontWeight: 700 }}>{block.title}</h3>
                    <span className="badge badge-indigo">{block.duration}</span>
                  </div>
                  <p className="text-muted" style={{ fontSize: '0.9rem', marginBottom: 12, lineHeight: 1.6 }}>
                    {block.summary}
                  </p>
                  <ul className="guide-bullet-list" style={{ marginBottom: 14 }}>
                    {block.points.map((pt) => (
                      <li key={pt}>{pt}</li>
                    ))}
                  </ul>
                  <div className="guide-tip-box">
                    <Lightbulb size={15} style={{ color: 'var(--accent-ochre)', flexShrink: 0, marginTop: 2 }} />
                    <div>
                      <strong>Thực hành ngay:</strong> {block.tip}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </section>

          <section className="surface surface-pad">
            <div className="section-head" style={{ marginBottom: 16 }}>
              <div>
                <span className="badge badge-jade" style={{ marginBottom: 6 }}>
                  Áp dụng cho mọi bài học HSK 1 → HSK 4
                </span>
                <h2 className="section-title">Quy trình 5 bước học trọn 1 bài trên web ({dailyPace} phút/ngày)</h2>
                <p className="text-muted" style={{ fontSize: '0.88rem', marginTop: 4 }}>
                  Mỗi bài học nên chia làm <strong>2 buổi học</strong> (Buổi 1: Bước 1–3; Buổi 2: Bước 4–5) để não kịp
                  chuyển trí nhớ ngắn hạn thành dài hạn.
                </p>
              </div>
            </div>

            <div className="guide-cycle-list">
              {FIVE_STEP_LESSON_CYCLE.map((item) => {
                const mins = Math.max(5, Math.round((dailyPace * item.sharePercent) / 100));
                return (
                  <article key={item.step} className="guide-cycle-card">
                    <div className="guide-cycle-badge">
                      <span className="guide-cycle-num">Bước {item.step}</span>
                      <span className="guide-cycle-time mono">~{mins} phút</span>
                    </div>
                    <div className="guide-cycle-body">
                      <div className="guide-cycle-head">
                        <div>
                          <h3 style={{ fontSize: '1.02rem', fontWeight: 700, marginBottom: 4 }}>{item.title}</h3>
                          <p className="text-muted" style={{ fontSize: '0.88rem' }}>
                            {item.summary}
                          </p>
                        </div>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => handleActionNavigate(item.to)}
                        >
                          <span>{item.toolLabel}</span>
                          <ArrowRight size={14} />
                        </button>
                      </div>
                      <ul className="guide-bullet-list" style={{ marginTop: 10 }}>
                        {item.actions.map((act) => (
                          <li key={act}>{act}</li>
                        ))}
                      </ul>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* TAB 3: WEEKLY TEMPLATE & 4-WEEK EXAM SPRINT */}
      {activeTab === 'schedule' && (
        <div className="guide-section-stack">
          <section className="surface surface-pad">
            <div className="section-head" style={{ marginBottom: 16 }}>
              <div>
                <span className="badge badge-indigo" style={{ marginBottom: 6 }}>
                  Duy trì 2 bài mới / tuần · Chuẩn nhịp bền vững
                </span>
                <h2 className="section-title">Lịch học mẫu 7 ngày trong tuần</h2>
                <p className="text-muted" style={{ fontSize: '0.88rem', marginTop: 4 }}>
                  Nếu bạn bận học/đi làm, chỉ cần giữ nguyên nguyên tắc vàng: <strong>không bỏ Flashcard SRS quá 1
                  ngày</strong> và dành Thứ 7 để tổng ôn.
                </p>
              </div>
            </div>

            <div className="guide-week-grid">
              {WEEKLY_TEMPLATE.map((row) => (
                <article key={row.day} className="guide-day-card">
                  <div className="guide-day-head">
                    <span className="guide-day-name">{row.day}</span>
                    <span className="badge badge-neutral">{row.tag}</span>
                  </div>
                  <p className="guide-day-tasks">{row.tasks}</p>
                </article>
              ))}
            </div>
          </section>

          <section className="surface surface-pad">
            <div className="section-head" style={{ marginBottom: 16 }}>
              <div>
                <span className="badge badge-primary" style={{ marginBottom: 6 }}>
                  Kế hoạch về đích
                </span>
                <h2 className="section-title">Lộ trình nước rút 4 tuần trước ngày thi HSK {activeLevel}</h2>
                <p className="text-muted" style={{ fontSize: '0.88rem', marginTop: 4 }}>
                  Bắt đầu lịch này khi bạn đã học xong ít nhất 85% bài học trong giáo trình mục tiêu.
                </p>
              </div>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => handleActionNavigate('/exams', activeLevel)}
              >
                <Award size={15} />
                <span>Mở phòng Đề thi sát thật 3.0</span>
              </button>
            </div>

            <div className="guide-sprint-grid">
              {FOUR_WEEK_EXAM_SPRINT.map((wk) => (
                <article key={wk.week} className="guide-sprint-card">
                  <div className="guide-sprint-title">{wk.week}</div>
                  <p className="guide-sprint-goal">
                    <CheckCircle2 size={15} style={{ color: 'var(--accent-jade)', flexShrink: 0, marginTop: 2 }} />
                    <span>{wk.goal}</span>
                  </p>
                  <ul className="guide-bullet-list">
                    {wk.steps.map((s) => (
                      <li key={s}>{s}</li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
