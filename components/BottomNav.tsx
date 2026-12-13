'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import Icon, { type IconName } from './Icon';

const NAV_ITEMS: { href: string; icon: IconName; label: string }[] = [
  { href: '/', icon: 'music', label: 'Jukebox' },
  { href: '/wunschliste', icon: 'queue', label: 'Wünsche' },
  { href: '/fotos', icon: 'camera', label: 'Fotos' },
];

export default function BottomNav() {
  const pathname = usePathname();

  return (
    <nav className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[60] flex justify-around items-center h-[72px] w-[92%] max-w-[360px] px-6 bg-surface-container-high/70 backdrop-blur-3xl rounded-full border border-white/10 shadow-[0_20px_40px_rgba(0,0,0,0.6)]">
      {NAV_ITEMS.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          className={`flex flex-col items-center transition-all duration-300 active:scale-90 ${
            pathname === item.href ? 'text-secondary scale-110 -translate-y-1' : 'text-on-surface/60 hover:text-primary'
          }`}
        >
          <Icon name={item.icon} className="size-6" />
          <span className="text-[9px] font-bold uppercase tracking-widest mt-1">{item.label}</span>
        </Link>
      ))}
    </nav>
  );
}
