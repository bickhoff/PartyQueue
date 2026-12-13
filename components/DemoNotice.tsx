'use client';

import Link from 'next/link';
import { usePublicConfig } from '@/lib/hooks';

const VIEWS = [
  { href: '/dj', label: 'DJ-Pult' },
  { href: '/admin', label: 'Admin' },
  { href: '/kiosk', label: 'Gasttisch (Tablet)' },
  { href: '/anleitung', label: 'Aushang mit QR-Code' },
];

/** Explains the demo and links to the views guests would not normally see. */
export default function DemoNotice() {
  const { demoMode } = usePublicConfig();
  if (!demoMode) return null;

  return (
    <aside className="mb-8 rounded-2xl border border-tertiary/30 bg-tertiary/10 p-4 text-sm">
      <p className="font-bold text-tertiary mb-1">Demo-Modus</p>
      <p className="text-on-surface-variant mb-3">
        Songs, Gäste und Player sind erfunden und werden alle 30 Minuten zurückgesetzt. Weitere Ansichten:
      </p>
      <div className="flex flex-wrap gap-2">
        {VIEWS.map((view) => (
          <Link key={view.href} href={view.href} className="rounded-full bg-white/10 hover:bg-white/20 px-3 py-1.5 font-semibold">
            {view.label}
          </Link>
        ))}
      </div>
    </aside>
  );
}
