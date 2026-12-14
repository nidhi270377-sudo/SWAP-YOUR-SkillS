import { Award, Crown, Medal, Star } from 'lucide-react';

export default function MentorLeaderboard({ mentors = [], title = 'Mentor Leaderboard (Top 5)' }) {
  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white/80 p-5 shadow-sm backdrop-blur-md dark:border-slate-800/80 dark:bg-slate-900/75">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h3 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
            <Award className="h-4 w-4 text-amber-500" />
            {title}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Ranked by completed teaching sessions
          </p>
        </div>
      </div>

      <ul className="space-y-2.5">
        {mentors.map((row, idx) => {
          const PerformerIcon = idx === 0 ? Crown : idx < 3 ? Medal : Award;
          const badgeStyle =
            idx === 0
              ? 'bg-amber-100 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400'
              : idx === 1
              ? 'bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-200'
              : idx === 2
              ? 'bg-orange-100 text-orange-600 dark:bg-orange-950/60 dark:text-orange-400'
              : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400';

          return (
            <li
              key={row.user.id}
              className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-800/50"
            >
              <div className="flex items-center gap-3">
                <div
                  className={`flex h-8 w-8 items-center justify-center rounded-lg ${badgeStyle}`}
                  title={`Rank #${idx + 1}`}
                >
                  <PerformerIcon className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-900 dark:text-white">
                    #{idx + 1} {row.user.name}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {row.completedCount} completed • {row.offerCount} offers
                  </p>
                </div>
              </div>
              <div className="text-right">
                <p className="flex items-center justify-end gap-1 text-xs font-bold text-amber-500">
                  <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                  {row.avgRating > 0 ? row.avgRating.toFixed(1) : '—'}
                </p>
                <p className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                  +{row.creditsEarned} cr
                </p>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
