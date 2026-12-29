import { splitPinyinTokens } from '../utils/tones';

interface ToneTextProps {
  pinyin: string;
  colored?: boolean;
  className?: string;
}

export function ToneText({ pinyin, colored = true, className = '' }: ToneTextProps) {
  if (!colored) {
    return <span className={className}>{pinyin}</span>;
  }
  const tokens = splitPinyinTokens(pinyin);
  return (
    <span className={className}>
      {tokens.map((tok, i) => (
        <span key={i} className={`tone-${tok.tone}`}>
          {tok.text}
        </span>
      ))}
    </span>
  );
}
