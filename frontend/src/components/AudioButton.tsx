import React, { useState } from 'react';
import { Volume2 } from 'lucide-react';
import { speakChinese } from '../utils/speech';

interface AudioButtonProps {
  text: string;
  rate?: number;
  label?: string;
  size?: 'xs' | 'sm' | 'md';
  id?: string;
}

export function AudioButton({ text, rate = 0.92, label, size = 'sm', id }: AudioButtonProps) {
  const [playing, setPlaying] = useState(false);

  const handleSpeak = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!text) return;
    setPlaying(true);
    speakChinese(text, rate);
    window.setTimeout(() => setPlaying(false), 900);
  };

  if (label) {
    return (
      <button
        id={id}
        type="button"
        className={`btn btn-secondary ${size === 'sm' || size === 'xs' ? 'btn-sm' : ''}`}
        onClick={handleSpeak}
        title={`Nghe phát âm: ${text}`}
      >
        <Volume2 size={15} />
        <span>{label}</span>
      </button>
    );
  }

  return (
    <button
      id={id}
      type="button"
      className={`btn-icon ${size === 'xs' ? 'btn-icon-xs' : ''} ${playing ? 'active' : ''}`}
      onClick={handleSpeak}
      aria-label={`Nghe phát âm ${text}`}
      title={`Nghe phát âm: ${text}`}
    >
      <Volume2 size={size === 'xs' ? 13 : 16} />
    </button>
  );
}
