import Link from 'next/link';
import { ArrowLeft, Compass } from 'lucide-react';

export default function NotFound() {
  return (
    <main className="min-h-dvh bg-[#04070E] text-slate-100 flex items-center justify-center p-5">
      <div className="w-full max-w-[390px] rounded-[28px] bg-[#0D1424]/95 border border-white/15 p-6 space-y-4 shadow-2xl">
        <div className="flex items-center gap-3">
          <div className="h-11 w-11 rounded-2xl bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 flex items-center justify-center shrink-0">
            <Compass className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs font-medium text-emerald-300">Health Planner</p>
            <h1 className="text-base font-semibold text-white">Seite nicht gefunden</h1>
          </div>
        </div>

        <p className="text-xs text-slate-300 leading-relaxed">
          Diese Ansicht existiert nicht oder wurde verschoben. Du kannst direkt zu deinem Tagesplan zurückkehren.
        </p>

        <Link
          href="/"
          className="w-full min-h-[46px] rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs flex items-center justify-center gap-2 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Zurück zum Tagesplan</span>
        </Link>
      </div>
    </main>
  );
}
