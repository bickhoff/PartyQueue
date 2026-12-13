'use client';

import { useEffect, useState } from 'react';
import type { AccentColor, Suggestion } from '@/lib/types';
import Icon from './Icon';
import Spinner from './Spinner';

const ACCENTS: Record<AccentColor, { text: string; bg: string; border: string }> = {
  primary: { text: 'text-primary', bg: 'bg-primary', border: 'border-primary/40' },
  secondary: { text: 'text-secondary', bg: 'bg-secondary', border: 'border-secondary/40' },
  tertiary: { text: 'text-tertiary', bg: 'bg-tertiary', border: 'border-tertiary/40' },
};

function Countdown({ until }: { until: string }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(interval);
  }, []);

  const left = new Date(until).getTime() - now;
  const text = left <= 0 ? 'Wird ausgewertet...' : `${Math.floor(left / 60_000)}:${String(Math.floor((left % 60_000) / 1000)).padStart(2, '0')}`;
  return <span className="text-on-surface-variant/70 text-xs font-mono tabular-nums">{text}</span>;
}

export default function SuggestionList({ suggestions, onVote }: { suggestions: Suggestion[]; onVote: (id: string) => void }) {
  if (suggestions.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 py-8">
        <Spinner />
        <p className="text-on-surface-variant text-sm">Neue Vorschläge werden geladen...</p>
      </div>
    );
  }

  const total = suggestions.reduce((sum, s) => sum + s.votes, 0);

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between px-1">
        <span className="flex items-center gap-2">
          <Icon name="timer" className="size-4 text-secondary" />
          <Countdown until={suggestions[0].expiresAt} />
        </span>
        <span className="text-on-surface-variant/60 text-xs">
          {total} {total === 1 ? 'Stimme' : 'Stimmen'} insgesamt
        </span>
      </div>

      {suggestions.map((suggestion) => {
        const accent = ACCENTS[suggestion.color];
        return (
          <div
            key={suggestion.id}
            className={`flex items-center gap-3.5 p-2.5 rounded-xl glass-card border transition-colors ${suggestion.hasVoted ? accent.border : 'border-white/5'}`}
          >
            <img src={suggestion.albumCover} alt="" className="size-11 rounded-lg object-cover shrink-0 shadow-md" />
            <div className="flex-1 min-w-0">
              <span className={`text-[8px] font-extrabold uppercase tracking-wider px-1.5 py-0.5 rounded bg-white/5 ${accent.text}`}>
                {suggestion.category}
              </span>
              <h4 className="text-sm font-bold truncate leading-tight mt-1">{suggestion.title}</h4>
              <p className="text-xs text-on-surface-variant truncate leading-tight mt-0.5">{suggestion.artist}</p>
            </div>
            <div className="shrink-0 flex items-center gap-2.5 pl-2 border-l border-white/5">
              {suggestion.votes > 0 && <span className={`text-[11px] font-bold ${accent.text}`}>{suggestion.votes} ♥</span>}
              <button
                onClick={() => onVote(suggestion.id)}
                aria-label={`Für ${suggestion.title} stimmen`}
                aria-pressed={suggestion.hasVoted}
                className={`p-2.5 rounded-full transition-all active:scale-95 ${suggestion.hasVoted ? `${accent.bg} text-black` : 'bg-white/5 hover:bg-white/10'}`}
              >
                <Icon name={suggestion.hasVoted ? 'check' : 'heart'} className="size-4" />
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
