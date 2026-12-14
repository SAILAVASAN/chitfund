import { ArrowRight, ShieldCheck } from 'lucide-react';

interface SignedOutViewProps {
  onSignInAgain: () => void;
}

export function SignedOutView({ onSignInAgain }: SignedOutViewProps) {
  return (
    <main
      className="min-h-screen bg-[#061428] text-white flex items-center justify-center p-6 relative overflow-hidden"
      style={{
        backgroundImage:
          'radial-gradient(circle at 50% 45%, rgba(34, 211, 238, 0.14), transparent 55%), linear-gradient(to right, rgba(148, 163, 184, 0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(148, 163, 184, 0.06) 1px, transparent 1px)',
        backgroundSize: '100% 100%, 40px 40px, 40px 40px',
      }}
    >
      <div className="relative z-10 max-w-md w-full text-center space-y-6 rounded-3xl border border-white/10 bg-slate-950/60 backdrop-blur-xl p-8 sm:p-10 shadow-2xl">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-900 border border-cyan-400/25 shadow-lg shadow-cyan-500/15">
          <img src="/favicon.svg" alt="ChitFlow Pro" className="h-12 w-12" />
        </div>

        <div className="space-y-2">
          <div className="font-display text-3xl font-bold tracking-tight text-white">
            ChitFlow <span className="text-cyan-400">Pro</span>
          </div>
          <h1 className="font-display text-2xl font-semibold text-slate-100">Thank You.</h1>
          <p className="text-xs leading-relaxed text-slate-400">
            Your session has ended safely. Thank you for using ChitFlow Pro for transparent chit fund operations.
          </p>
        </div>

        <button
          type="button"
          onClick={onSignInAgain}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 py-3 text-sm font-bold text-slate-950 hover:opacity-95 transition shadow-lg shadow-cyan-500/20"
        >
          Sign In Again
          <ArrowRight className="h-4 w-4" />
        </button>

        <div className="pt-2 flex items-center justify-center gap-1.5 text-[11px] text-slate-500">
          <ShieldCheck className="h-3.5 w-3.5 text-cyan-400" />
          <span>chitflowpro.com • Session Cleared</span>
        </div>
      </div>
    </main>
  );
}
