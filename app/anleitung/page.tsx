import Link from 'next/link';
import QRCode from 'qrcode';
import Icon, { type IconName } from '@/components/Icon';
import PrintButton from '@/components/PrintButton';
import { appUrl } from '@/server/config';
import { getSettings } from '@/server/services/settings';

// The address and the event name are only known at runtime.
export const dynamic = 'force-dynamic';

const STEPS: { icon: IconName; title: string; text: string }[] = [
  { icon: 'search', title: 'Songs wünschen', text: 'Suche deinen Lieblingssong und tippe ihn an. Er landet in der Warteschlange.' },
  { icon: 'heart', title: 'Abstimmen', text: 'Keine Idee? Stimme für einen Vorschlag. Der beliebteste Song wird gespielt.' },
  { icon: 'camera', title: 'Fotos teilen', text: 'Lade Schnappschüsse hoch. Sie erscheinen sofort auf der Foto-Pinnwand.' },
];

/** A printable notice that tells guests how to join. */
export default async function GuidePage() {
  const url = appUrl();
  const [{ eventName }, qrCode] = await Promise.all([getSettings(), QRCode.toDataURL(url, { width: 480, margin: 1 })]);

  return (
    <div className="min-h-screen bg-white text-slate-900">
      <div className="max-w-4xl mx-auto p-6 flex justify-between items-center print:hidden">
        <Link href="/" className="text-slate-500 flex items-center gap-2 font-medium">
          <Icon name="back" className="size-4" />
          Zur Jukebox
        </Link>
        <PrintButton />
      </div>

      <main className="max-w-4xl mx-auto p-8">
        <header className="text-center mb-12">
          <p className="text-primary-container font-black text-sm uppercase tracking-widest mb-3">{eventName}</p>
          <h1 className="font-headline text-5xl font-black leading-tight">Musikwünsche &amp; Foto-Wall</h1>
          <p className="text-slate-600 text-xl mt-4">Bestimme den Soundtrack des Abends mit deinem Smartphone mit!</p>
        </header>

        <div className="grid md:grid-cols-3 print:grid-cols-3 gap-10 items-center">
          <ol className="md:col-span-2 print:col-span-2 space-y-8">
            {STEPS.map((step, index) => (
              <li key={step.title} className="flex gap-5">
                <span className="size-12 rounded-2xl bg-pink-100 text-pink-600 flex items-center justify-center shrink-0">
                  <Icon name={step.icon} className="size-6" />
                </span>
                <div>
                  <h2 className="text-2xl font-extrabold mb-1">{index + 1}. {step.title}</h2>
                  <p className="text-slate-600">{step.text}</p>
                </div>
              </li>
            ))}
          </ol>
          <figure className="text-center">
            <img src={qrCode} alt={`QR-Code zu ${url}`} className="w-52 mx-auto" />
            <figcaption className="mt-3">
              <span className="block text-xs text-slate-400 font-bold uppercase tracking-wider">QR-Code scannen</span>
              <span className="text-sm font-extrabold break-all select-all">{url.replace(/^https?:\/\//, '')}</span>
            </figcaption>
          </figure>
        </div>
      </main>
    </div>
  );
}
