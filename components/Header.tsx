'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { usePublicConfig } from '@/lib/hooks';

const NAV_ITEMS = [
  { href: '/', label: 'Jukebox' },
  { href: '/wunschliste', label: 'Wunschliste' },
  { href: '/fotos', label: 'Fotos' },
];

export default function Header() {
  const pathname = usePathname();
  const { eventName } = usePublicConfig();

  return (
    <header className="fixed top-4 left-4 right-4 md:left-auto md:right-8 md:w-auto z-50 bg-surface-container-high/60 backdrop-blur-2xl rounded-full border border-white/10 shadow-lg p-2 flex justify-between items-center">
      <Link href="/" className="flex items-center gap-3 pl-2 pr-4">
        <img src="/logo.svg" alt="" className="size-10 rounded-full ring-2 ring-primary/20" />
        <span className="font-headline text-xl md:text-2xl tracking-tight font-bold">{eventName}</span>
      </Link>
      <nav className="hidden md:flex gap-6 items-center px-4 border-l border-white/10 ml-2 h-8">
        {NAV_ITEMS.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={`font-semibold text-[10px] uppercase tracking-wider transition-colors ${
              pathname === item.href ? 'text-secondary' : 'text-on-background/70 hover:text-secondary'
            }`}
          >
            {item.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
