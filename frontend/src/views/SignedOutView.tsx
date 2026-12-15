import { ArrowLeft, ArrowRight, ShieldCheck } from 'lucide-react';

interface SignedOutViewProps {
  onSignInAgain: () => void;
  onBackHome: () => void;
}

export function SignedOutView({ onSignInAgain, onBackHome }: SignedOutViewProps) {
  return (
    <main
      className="min-h-screen bg-[linear-gradient(145deg,#091512,#12382d)] text-white flex items-center justify-center p-6 relative overflow-hidden"
      style={{
        backgroundImage:
          'radial-gradient(circle at 50% 45%, rgba(16, 185, 129, 0.16), transparent 55%), linear-gradient(to right, rgba(255, 255, 255, 0.04) 1px, transparent 1px), linear-gradient(to bottom, rgba(255, 255, 255, 0.04) 1px, transparent 1px), linear-gradient(145deg, #091512, #12382d)',
        backgroundSize: '100% 100%, 40px 40px, 40px 40px, 100% 100%',
      }}
    >
      <div className="relative z-10 max-w-md w-full text-center space-y-6 rounded-[24px] border border-white/15 bg-white p-8 sm:p-10 text-slate-900 shadow-[0_24px_80px_rgba(0,0,0,0.35)]">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-950 border border-emerald-800 shadow-lg">
          <img src="/favicon.svg" alt="ChitFlow Pro" className="h-12 w-12" />
        </div>

        <div className="space-y-2">
          <div className="font-display text-3xl font-bold tracking-tight text-slate-950">
            ChitFlow <span className="text-emerald-700">Pro</span>
          </div>
          <h1 className="font-display text-2xl font-semibold text-slate-800">Thank You.</h1>
          <p className="text-xs leading-relaxed text-slate-500">
            Your session has ended safely. Thank you for using ChitFlow Pro for transparent chit fund operations.
          </p>
        </div>

        <div className="space-y-2.5">
          <button
            type="button"
            onClick={onSignInAgain}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-800 py-3.5 text-sm font-bold text-white hover:bg-emerald-900 transition shadow-[0_12px_28px_rgba(6,95,70,0.20)]"
          >
            Sign In Again
            <ArrowRight className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white py-3 text-xs font-bold text-slate-700 hover:bg-slate-50 transition"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Home
          </button>
        </div>

        <div className="pt-2 flex items-center justify-center gap-1.5 text-[11px] text-slate-400">
          <ShieldCheck className="h-3.5 w-3.5 text-emerald-700" />
          <span>chitflowpro.com • Session Cleared</span>
        </div>
      </div>
    </main>
  );
}
