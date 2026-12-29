import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpenText,
  Volume2,
  Square,
  Eye,
  EyeOff,
  Sparkles,
  CheckCircle2,
  XCircle,
  ChevronDown,
  ChevronUp,
  Lightbulb,
} from 'lucide-react';
import type { ReadingText, VocabItem } from '../types';
import { AudioButton } from './AudioButton';
import { ToneText } from './ToneText';

interface ReadingPassagePanelProps {
  readingText: ReadingText;
  lessonVocab: VocabItem[];
  onSelectVocab: (word: VocabItem) => void;
}

export function ReadingPassagePanel({
  readingText,
  lessonVocab,
  onSelectVocab,
}: ReadingPassagePanelProps) {
  const [showStudyBlocks, setShowStudyBlocks] = useState(true);
  const [highlightVocab, setHighlightVocab] = useState(true);
  const [blockOverrides, setBlockOverrides] = useState<Record<number, boolean>>({});
  const [speakingIdx, setSpeakingIdx] = useState<number | null>(null);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, string>>({});
  const stopFlagRef = useRef(false);

  // Reset per-lesson UI state when navigating between lessons
  useEffect(() => {
    setBlockOverrides({});
    setSelectedAnswers({});
    stopReading();
    return () => stopReading();
  }, [readingText.id]);

  const stopReading = () => {
    stopFlagRef.current = true;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setSpeakingIdx(null);
  };

  const playSequence = (paraIndices: number[], rate = 0.9) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    stopFlagRef.current = false;

    const voices = window.speechSynthesis.getVoices();
    const zhVoice =
      voices.find((v) => v.lang.toLowerCase() === 'zh-cn') ||
      voices.find((v) => v.lang.toLowerCase().startsWith('zh'));

    let cursor = 0;
    const speakNext = () => {
      if (stopFlagRef.current || cursor >= paraIndices.length) {
        setSpeakingIdx(null);
        return;
      }
      const pIdx = paraIndices[cursor];
      const para = readingText.paragraphs.find((p) => p.index === pIdx);
      if (!para) {
        cursor += 1;
        speakNext();
        return;
      }
      setSpeakingIdx(pIdx);
      const utter = new SpeechSynthesisUtterance(para.zh);
      utter.lang = 'zh-CN';
      utter.rate = rate;
      if (zhVoice) utter.voice = zhVoice;
      utter.onend = () => {
        cursor += 1;
        speakNext();
      };
      utter.onerror = () => {
        setSpeakingIdx(null);
      };
      window.speechSynthesis.speak(utter);
    };
    speakNext();
  };

  // Build lookup map from hanzi -> VocabItem for clickable highlights
  const vocabByHanzi = useMemo(() => {
    const map = new Map<string, VocabItem>();
    for (const v of lessonVocab) {
      if (v.hanzi && !map.has(v.hanzi)) {
        map.set(v.hanzi, v);
      }
    }
    return map;
  }, [lessonVocab]);

  const highlightRegex = useMemo(() => {
    const words = Array.from(vocabByHanzi.keys())
      .filter((h) => h.length >= 1)
      .sort((a, b) => b.length - a.length);
    if (words.length === 0) return null;
    const escaped = words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    return new RegExp(`(${escaped.join('|')})`, 'g');
  }, [vocabByHanzi]);

  const renderHighlightedZh = (text: string) => {
    if (!highlightVocab || !highlightRegex) return text;
    const parts = text.split(highlightRegex);
    return parts.map((seg, i) => {
      const matched = vocabByHanzi.get(seg);
      if (!matched) return <React.Fragment key={i}>{seg}</React.Fragment>;
      return (
        <button
          key={i}
          type="button"
          className="reading-vocab-hit"
          title={`${matched.hanzi} (${matched.pinyin}): ${matched.vi}`}
          onClick={() => onSelectVocab(matched)}
        >
          {seg}
        </button>
      );
    });
  };

  const isBlockVisible = (blockIndex: number) => {
    if (blockOverrides[blockIndex] !== undefined) return blockOverrides[blockIndex];
    return showStudyBlocks;
  };

  const toggleSingleBlock = (blockIndex: number) => {
    setBlockOverrides((prev) => ({
      ...prev,
      [blockIndex]: !isBlockVisible(blockIndex),
    }));
  };

  const toggleAllBlocks = () => {
    const next = !showStudyBlocks;
    setShowStudyBlocks(next);
    setBlockOverrides({});
  };

  const allParaIndices = readingText.paragraphs.map((p) => p.index);

  return (
    <div className="reading-root">
      {/* Header Card */}
      <section className="surface surface-pad reading-header-card">
        <div className="reading-header-top">
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center', marginBottom: 8 }}>
            <span className="badge badge-primary">
              <BookOpenText size={12} />
              <span>Bài khóa HSK {readingText.level} · Bài {readingText.order}</span>
            </span>
            <span className="badge badge-indigo">{readingText.genreVi}</span>
            <span className="badge badge-neutral">
              {readingText.paragraphs.length} đoạn · {readingText.studyBlocks.length} cụm Pinyin & Dịch
            </span>
          </div>
          <h2 className="hanzi-display reading-title-zh">{readingText.titleZh}</h2>
          <ToneText pinyin={readingText.titlePinyin} className="reading-title-py" />
          <div className="reading-title-vi">{readingText.titleVi}</div>
          <p className="text-muted" style={{ marginTop: 8, fontSize: '0.92rem' }}>
            {readingText.introVi}
          </p>
        </div>

        {/* Reading Controls Toolbar */}
        <div className="reading-toolbar">
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {speakingIdx !== null ? (
              <button
                id="reading-stop-audio-btn"
                type="button"
                className="btn btn-primary btn-sm"
                onClick={stopReading}
              >
                <Square size={14} />
                <span>Dừng đọc (Đoạn {speakingIdx})</span>
              </button>
            ) : (
              <>
                <button
                  id="reading-play-all-btn"
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => playSequence(allParaIndices, 0.9)}
                >
                  <Volume2 size={15} />
                  <span>Nghe cả bài khóa</span>
                </button>
                <button
                  id="reading-play-slow-btn"
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => playSequence(allParaIndices, 0.74)}
                >
                  <Volume2 size={15} />
                  <span>Nghe chậm 0.74x</span>
                </button>
              </>
            )}
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            <button
              id="reading-toggle-blocks-btn"
              type="button"
              className={`chip ${showStudyBlocks ? 'active' : ''}`}
              onClick={toggleAllBlocks}
            >
              {showStudyBlocks ? <Eye size={14} /> : <EyeOff size={14} />}
              <span>{showStudyBlocks ? 'Đang kẹp Pinyin & Dịch (3–4 đoạn)' : 'Đã ẩn Pinyin & Dịch (Tự đọc)'}</span>
            </button>
            <button
              id="reading-toggle-vocab-btn"
              type="button"
              className={`chip ${highlightVocab ? 'active' : ''}`}
              onClick={() => setHighlightVocab((v) => !v)}
            >
              <Sparkles size={14} />
              <span>Đánh dấu từ vựng bài học</span>
            </button>
          </div>
        </div>
      </section>

      {/* Interleaved Reading Groups: 3-4 Hanzi Paragraphs -> Pinyin & Vietnamese Study Block */}
      <div className="reading-blocks-stack">
        {readingText.studyBlocks.map((block) => {
          const groupParas = readingText.paragraphs.filter(
            (p) => p.index >= block.fromParagraph && p.index <= block.toParagraph
          );
          const visible = isBlockVisible(block.blockIndex);
          const groupIndices = groupParas.map((p) => p.index);

          return (
            <section key={block.blockIndex} className="reading-segment-group">
              {/* Chinese Hanzi Flow (3–4 paragraphs) */}
              <div className="surface reading-hanzi-card">
                <div className="reading-segment-head">
                  <span className="mono text-subtle" style={{ fontSize: '0.8rem', fontWeight: 600 }}>
                    PHẦN {block.blockIndex} · ĐOẠN {block.fromParagraph}–{block.toParagraph} (CHỮ HÁN)
                  </span>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => playSequence(groupIndices, 0.9)}
                  >
                    <Volume2 size={14} />
                    <span>Nghe đoạn {block.fromParagraph}–{block.toParagraph}</span>
                  </button>
                </div>

                <div className="reading-para-list">
                  {groupParas.map((p) => (
                    <div
                      key={p.index}
                      className={`reading-para-row ${speakingIdx === p.index ? 'speaking' : ''}`}
                    >
                      <span className="reading-para-num mono">
                        {String(p.index).padStart(2, '0')}
                      </span>
                      <div className="reading-para-body">
                        {p.speaker && <span className="reading-speaker-badge">{p.speaker}</span>}
                        <p className="reading-zh-text hanzi">{renderHighlightedZh(p.zh)}</p>
                      </div>
                      <AudioButton text={p.zh} />
                    </div>
                  ))}
                </div>
              </div>

              {/* Interleaved Pinyin & Vietnamese Translation Block right after the 3-4 paragraphs */}
              <div className="reading-study-card">
                <button
                  type="button"
                  className="reading-study-head"
                  onClick={() => toggleSingleBlock(block.blockIndex)}
                  aria-expanded={visible}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span className="badge badge-jade">Pinyin & Dịch nghĩa</span>
                    <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>
                      Đoạn {block.fromParagraph}–{block.toParagraph}
                    </span>
                  </div>
                  <span className="text-muted" style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: '0.82rem' }}>
                    {visible ? 'Thu gọn' : 'Mở Pinyin & Dịch'}
                    {visible ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                  </span>
                </button>

                {visible && (
                  <div className="reading-study-list">
                    {groupParas.map((p) => (
                      <div key={p.index} className="reading-study-item">
                        <span className="reading-study-idx mono">
                          {String(p.index).padStart(2, '0')}
                        </span>
                        <div className="reading-study-content">
                          <div className="reading-study-py">
                            {p.speaker && <strong style={{ marginRight: 6 }}>{p.speaker}:</strong>}
                            <ToneText pinyin={p.pinyin} />
                          </div>
                          <div className="reading-study-vi">{p.vi}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>
          );
        })}
      </div>

      {/* Key Lesson Vocab appearing in this text */}
      {readingText.keyVocab.length > 0 && (
        <section className="surface surface-pad">
          <div className="form-label" style={{ marginBottom: 10 }}>
            Từ vựng trọng tâm của bài xuất hiện trong bài khóa (nhấn để xem chi tiết & phát âm):
          </div>
          <div className="reading-key-vocab-grid">
            {readingText.keyVocab.map((kv) => {
              const fullWord = vocabByHanzi.get(kv.hanzi);
              return (
                <button
                  key={kv.id}
                  type="button"
                  className="reading-vocab-chip"
                  onClick={() => fullWord && onSelectVocab(fullWord)}
                >
                  <span className="hanzi" style={{ fontWeight: 600, fontSize: '1.02rem' }}>{kv.hanzi}</span>
                  <span className="text-subtle" style={{ fontSize: '0.78rem' }}>{kv.pinyin}</span>
                  <span className="text-muted" style={{ fontSize: '0.78rem' }}>{kv.vi}</span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Cultural & Language Note */}
      {readingText.culturalNoteVi && (
        <div className="grammar-tip" style={{ marginTop: 0, display: 'flex', gap: 10, alignItems: 'flex-start' }}>
          <Lightbulb size={18} style={{ flexShrink: 0, marginTop: 2, color: 'var(--accent-ochre)' }} />
          <div>
            <strong>Ghi chú văn hóa & mẹo đọc hiểu:</strong> {readingText.culturalNoteVi}
          </div>
        </div>
      )}

      {/* Quick Comprehension Questions */}
      {readingText.questions.length > 0 && (
        <section className="surface surface-pad">
          <h3 style={{ marginBottom: 4 }}>Kiểm tra nhanh Đọc hiểu bài khóa</h3>
          <p className="text-muted" style={{ fontSize: '0.86rem', marginBottom: 16 }}>
            Trả lời nhanh {readingText.questions.length} câu hỏi sau khi đọc để kiểm tra mức độ nắm ý chính.
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {readingText.questions.map((q, qIdx) => {
              const chosen = selectedAnswers[qIdx];
              const isAnswered = Boolean(chosen);
              const isRight = chosen === q.answer;

              return (
                <div key={qIdx} className="reading-quiz-box">
                  <div className="hanzi" style={{ fontWeight: 600, fontSize: '1rem', marginBottom: 10 }}>
                    Câu {qIdx + 1}. {q.prompt}
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {q.options.map((optLabel, oIdx) => {
                      const isThisSelected = chosen === optLabel;
                      const isThisCorrect = optLabel === q.answer;
                      let stateClass = '';
                      if (isAnswered) {
                        if (isThisCorrect) stateClass = 'correct';
                        else if (isThisSelected) stateClass = 'wrong';
                      }
                      return (
                        <button
                          key={oIdx}
                          type="button"
                          className={`quiz-option ${stateClass}`}
                          style={{ padding: '10px 14px' }}
                          onClick={() => setSelectedAnswers((prev) => ({ ...prev, [qIdx]: optLabel }))}
                        >
                          <span className="hanzi">
                            <span className="mono text-subtle" style={{ marginRight: 8 }}>
                              {String.fromCharCode(65 + oIdx)}.
                            </span>
                            {optLabel}
                          </span>
                          {isAnswered && isThisCorrect && <CheckCircle2 size={16} style={{ color: 'var(--accent-jade)' }} />}
                          {isAnswered && isThisSelected && !isThisCorrect && <XCircle size={16} style={{ color: 'var(--danger)' }} />}
                        </button>
                      );
                    })}
                  </div>
                  {isAnswered && (
                    <div
                      className="text-muted"
                      style={{
                        marginTop: 10,
                        padding: '9px 12px',
                        borderRadius: 'var(--radius-md)',
                        background: isRight ? 'var(--accent-jade-soft)' : 'var(--danger-soft)',
                        fontSize: '0.85rem',
                        color: 'var(--ink-primary)',
                      }}
                    >
                      <strong>{isRight ? 'Chính xác! ' : 'Chưa đúng — '}</strong>
                      {q.explanationVi}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
