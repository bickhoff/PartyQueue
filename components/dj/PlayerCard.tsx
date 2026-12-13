'use client';

import { useState } from 'react';
import Card from '@/components/Card';
import Icon from '@/components/Icon';
import { showToast } from '@/components/Toast';
import { api, errorMessage } from '@/lib/api';
import { useQueue } from '@/lib/hooks';

export default function PlayerCard() {
  const { currentSong, refresh } = useQueue();
  const [isBusy, setIsBusy] = useState(false);

  const control = async (action: 'play' | 'pause' | 'skip') => {
    setIsBusy(true);
    try {
      await api('/api/dj/control', { body: { action } });
      await refresh();
    } catch (error) {
      showToast('Steuerung nicht möglich', errorMessage(error), 'error');
    }
    setIsBusy(false);
  };

  const isPlaying = !!currentSong?.isPlaying;

  return (
    <Card title="Wiedergabe" icon="playCircle">
      {currentSong ? (
        <div className="flex gap-4 items-center bg-white/5 p-3 rounded-xl">
          <img src={currentSong.albumCover} alt="" className="size-16 rounded-lg object-cover" />
          <div className="min-w-0 flex-1">
            <h3 className="font-bold text-sm truncate">{currentSong.title}</h3>
            <p className="text-xs text-on-surface-variant truncate">{currentSong.artist}</p>
            <span className="inline-block text-[10px] font-bold text-secondary bg-secondary/15 px-2 py-0.5 rounded-full mt-2">
              {isPlaying ? 'Läuft' : 'Pausiert'}
            </span>
          </div>
        </div>
      ) : (
        <p className="bg-white/5 p-4 rounded-xl text-center text-xs text-on-surface-variant">Keine aktive Wiedergabe erkannt.</p>
      )}

      <div className="flex gap-3">
        <button
          disabled={isBusy || !currentSong}
          onClick={() => control(isPlaying ? 'pause' : 'play')}
          className="flex-1 bg-surface-container-highest disabled:opacity-50 font-bold py-2.5 rounded-xl border border-white/5 flex items-center justify-center gap-2 text-xs"
        >
          <Icon name={isPlaying ? 'pause' : 'play'} className="size-4" />
          {isPlaying ? 'Pause' : 'Play'}
        </button>
        <button
          disabled={isBusy || !currentSong}
          onClick={() => control('skip')}
          className="flex-1 bg-primary text-white font-bold py-2.5 rounded-xl disabled:opacity-50 flex items-center justify-center gap-2 text-xs"
        >
          <Icon name="skip" className="size-4" />
          Nächster
        </button>
      </div>
    </Card>
  );
}
