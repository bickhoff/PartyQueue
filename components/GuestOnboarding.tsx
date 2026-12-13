'use client';

import { useState } from 'react';
import { usePublicConfig } from '@/lib/hooks';

export default function GuestOnboarding({ onSubmit }: { onSubmit: (name: string) => void }) {
  const [name, setName] = useState('');
  const { eventName } = usePublicConfig();

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="glass-card max-w-md w-full p-8 rounded-2xl shadow-[0_32px_64px_rgba(0,0,0,0.6)] animate-[fadeIn_0.4s_ease-out]">
        <div className="text-center mb-8">
          <img src="/logo.svg" alt="" className="size-20 mx-auto mb-6 rounded-full ring-4 ring-primary/10" />
          <h1 className="font-headline text-4xl font-bold mb-3">Willkommen!</h1>
          <p className="text-on-surface-variant text-lg">bei {eventName}</p>
        </div>

        <form
          className="space-y-6"
          onSubmit={(event) => {
            event.preventDefault();
            if (name.trim()) onSubmit(name.trim());
          }}
        >
          <label className="block">
            <span className="block font-semibold mb-3 text-sm uppercase tracking-wider">Wie heißt du?</span>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={30}
              autoFocus
              required
              placeholder="Dein Name"
              className="w-full px-6 py-4 bg-surface-container-lowest border border-outline-variant/15 rounded-xl focus:outline-none focus:ring-2 focus:ring-secondary/50 placeholder:text-on-surface-variant/50"
            />
          </label>
          <button
            type="submit"
            disabled={!name.trim()}
            className="w-full py-4 rounded-xl bg-gradient-to-br from-primary to-primary-container text-white font-semibold text-lg shadow-lg active:scale-95 transition-all disabled:opacity-50"
          >
            Los geht&apos;s!
          </button>
        </form>

        <p className="text-center text-on-surface-variant text-xs mt-6">
          Dein Name wird bei deinen Songwünschen und Fotos angezeigt.
        </p>
      </div>
    </div>
  );
}
