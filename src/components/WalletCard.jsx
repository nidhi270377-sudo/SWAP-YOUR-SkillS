import { ArrowDownRight, ArrowUpRight, CheckCircle2, RotateCcw, Wallet } from 'lucide-react';

export default function WalletCard({ user, summary }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-500 dark:text-slate-400">
            <Wallet className="h-4 w-4 text-brand-500" />
            <span>Credit Wallet — {user?.name}</span>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              {summary.balance}
            </span>
            <span className="text-base font-semibold text-slate-500 dark:text-slate-400">
              time credits
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Formula: {summary.startingCredits} starting credits + ({summary.ledgerNet >= 0 ? `+${summary.ledgerNet}` : summary.ledgerNet} net ledger) = {summary.balance}
          </p>
        </div>

        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${
            summary.reconciles
              ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800/70 dark:bg-emerald-950/50 dark:text-emerald-300'
              : 'border-rose-200 bg-rose-50 text-rose-700'
          }`}
        >
          <CheckCircle2 className="h-3.5 w-3.5" />
          {summary.reconciles ? 'Ledger Reconciled' : 'Balance Mismatch'}
        </span>
      </div>

      {/* Breakdown Metrics */}
      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl bg-slate-50 p-3.5 dark:bg-slate-800/70">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Starting Bonus</p>
          <p className="mt-1 text-lg font-bold text-slate-900 dark:text-white">
            {summary.startingCredits} cr
          </p>
        </div>

        <div className="rounded-xl bg-emerald-50/70 p-3.5 dark:bg-emerald-950/30">
          <p className="flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-400">
            <ArrowUpRight className="h-3.5 w-3.5" />
            Earned Teaching
          </p>
          <p className="mt-1 text-lg font-bold text-emerald-700 dark:text-emerald-300">
            +{summary.totalEarned} cr
          </p>
        </div>

        <div className="rounded-xl bg-rose-50/70 p-3.5 dark:bg-rose-950/30">
          <p className="flex items-center gap-1 text-xs font-medium text-rose-700 dark:text-rose-400">
            <ArrowDownRight className="h-3.5 w-3.5" />
            Spent Learning
          </p>
          <p className="mt-1 text-lg font-bold text-rose-700 dark:text-rose-300">
            -{summary.totalSpent} cr
          </p>
        </div>

        <div className="rounded-xl bg-amber-50/70 p-3.5 dark:bg-amber-950/30">
          <p className="flex items-center gap-1 text-xs font-medium text-amber-700 dark:text-amber-400">
            <RotateCcw className="h-3.5 w-3.5" />
            Refunded
          </p>
          <p className="mt-1 text-lg font-bold text-amber-700 dark:text-amber-300">
            +{summary.totalRefunded} cr
          </p>
        </div>
      </div>
    </section>
  );
}
