import { useEffect, useRef, useState } from 'react';
import HanziWriter from 'hanzi-writer';
import { Play, PenTool, Eye, EyeOff, RotateCcw, CheckCircle2 } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

interface HanziWriterPadProps {
  char: string;
  onQuizComplete?: (char: string, mistakes: number) => void;
}

export function HanziWriterPad({ char, onQuizComplete }: HanziWriterPadProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const writerRef = useRef<HanziWriter | null>(null);
  const { theme } = useTheme();

  const [mode, setMode] = useState<'view' | 'quiz'>('view');
  const [showOutline, setShowOutline] = useState(true);
  const [statusMsg, setStatusMsg] = useState('Nhấn "Xem thứ tự nét" hoặc "Tự tập viết" để bắt đầu.');
  const [quizDone, setQuizDone] = useState(false);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || !char) return;
    el.innerHTML = '';
    setMode('view');
    setQuizDone(false);
    setStatusMsg('Nhấn "Xem thứ tự nét" hoặc "Tự tập viết" để luyện chữ này.');

    const strokeColor = theme === 'dark' ? '#f2ece2' : '#1c1917';
    const radicalColor = theme === 'dark' ? '#df6653' : '#b83b2a';
    const outlineColor = theme === 'dark' ? '#463f37' : '#ddd4c5';

    const writer = HanziWriter.create(el, char, {
      width: 224,
      height: 224,
      padding: 12,
      showOutline: true,
      showCharacter: true,
      strokeColor,
      radicalColor,
      outlineColor,
      drawingColor: radicalColor,
      highlightColor: '#246a5a',
      strokeAnimationSpeed: 1.15,
      delayBetweenStrokes: 240,
      charDataLoader: async (character: string) => {
        const res = await fetch(`/hanzi-data/${encodeURIComponent(character)}.json`);
        if (!res.ok) throw new Error('Không tải được dữ liệu nét chữ.');
        return res.json();
      },
    });

    writerRef.current = writer;

    return () => {
      writerRef.current = null;
      if (el) el.innerHTML = '';
    };
  }, [char, theme]);

  const handleAnimate = () => {
    const w = writerRef.current;
    if (!w) return;
    setMode('view');
    setQuizDone(false);
    setStatusMsg('Đang mô phỏng thứ tự nét chuẩn...');
    w.cancelQuiz();
    w.showCharacter();
    w.animateCharacter({
      onComplete: () => {
        setStatusMsg('Đã hoàn tất mô phỏng. Hãy nhấn "Tự tập viết" để kiểm tra trí nhớ!');
      },
    });
  };

  const handleStartQuiz = () => {
    const w = writerRef.current;
    if (!w) return;
    setMode('quiz');
    setQuizDone(false);
    setStatusMsg('Hãy dùng chuột hoặc ngón tay vẽ từng nét đúng thứ tự vào ô chữ.');
    w.quiz({
      showHintAfterMisses: 2,
      highlightOnComplete: true,
      onMistake: () => {
        setStatusMsg('Nét chưa đúng hướng hoặc thứ tự — thử lại nhé (sai 2 lần sẽ có gợi ý).');
      },
      onCorrectStroke: (data) => {
        if (data.strokesRemaining > 0) {
          setStatusMsg(`Chính xác! Còn ${data.strokesRemaining} nét nữa.`);
        }
      },
      onComplete: (summary) => {
        setQuizDone(true);
        setMode('view');
        setStatusMsg(
          summary.totalMistakes === 0
            ? 'Xuất sắc! Bạn đã viết chuẩn xác 100% không sai nét nào.'
            : `Hoàn thành chữ "${char}" (${summary.totalMistakes} lần chỉnh nét).`
        );
        onQuizComplete?.(char, summary.totalMistakes);
      },
    });
  };

  const handleToggleOutline = () => {
    const w = writerRef.current;
    if (!w) return;
    const next = !showOutline;
    setShowOutline(next);
    if (next) w.showOutline();
    else w.hideOutline();
  };

  return (
    <div>
      <div className="mizige-box">
        <div ref={containerRef} id="hanzi-writer-canvas" aria-label={`Khung tập viết chữ ${char}`} />
      </div>

      <div
        style={{
          fontSize: '0.84rem',
          textAlign: 'center',
          minHeight: 38,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 6,
          color: quizDone ? 'var(--accent-jade)' : 'var(--ink-secondary)',
          fontWeight: quizDone ? 600 : 400,
          marginBottom: 12,
        }}
      >
        {quizDone && <CheckCircle2 size={16} />}
        <span>{statusMsg}</span>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'center' }}>
        <button id="hanzi-animate-btn" type="button" className="btn btn-secondary btn-sm" onClick={handleAnimate}>
          <Play size={14} />
          <span>Xem nét viết</span>
        </button>
        <button
          id="hanzi-quiz-btn"
          type="button"
          className={`btn btn-sm ${mode === 'quiz' ? 'btn-jade' : 'btn-primary'}`}
          onClick={handleStartQuiz}
        >
          {mode === 'quiz' ? <RotateCcw size={14} /> : <PenTool size={14} />}
          <span>{mode === 'quiz' ? 'Viết lại' : 'Tự tập viết'}</span>
        </button>
        <button
          id="hanzi-outline-btn"
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={handleToggleOutline}
          title="Bật / tắt khung nét mờ gợi ý"
        >
          {showOutline ? <EyeOff size={14} /> : <Eye size={14} />}
          <span>{showOutline ? 'Ẩn nét mờ' : 'Hiện nét mờ'}</span>
        </button>
      </div>
    </div>
  );
}
