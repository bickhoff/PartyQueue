'use client';

import Icon from './Icon';

export default function PrintButton() {
  return (
    <button onClick={() => window.print()} className="bg-gradient-to-br from-primary to-primary-container text-white px-6 py-2.5 rounded-full font-bold shadow-md flex items-center gap-2 text-sm">
      <Icon name="print" className="size-4" />
      Drucken / PDF
    </button>
  );
}
