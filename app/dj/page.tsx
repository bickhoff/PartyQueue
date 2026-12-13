import Header from '@/components/Header';
import MustPlayPanel from '@/components/dj/MustPlayPanel';
import PlayerCard from '@/components/dj/PlayerCard';
import StatsPanel from '@/components/dj/StatsPanel';
import SuggestionControls from '@/components/dj/SuggestionControls';

export default function DjPage() {
  return (
    <>
      <Header />
      <main className="pt-28 px-6 max-w-6xl mx-auto pb-24">
        <h1 className="font-headline text-4xl md:text-5xl font-extrabold mb-3 leading-tight">
          DJ-<span className="text-gradient-gold">Pult</span>
        </h1>
        <p className="text-on-surface-variant mb-10">Wiedergabe steuern, Stimmung setzen und sehen, was die Gäste wünschen.</p>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8 items-start">
          <PlayerCard />
          <SuggestionControls />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          <div className="lg:col-span-2">
            <MustPlayPanel />
          </div>
          <div className="space-y-6">
            <StatsPanel />
          </div>
        </div>
      </main>
    </>
  );
}
