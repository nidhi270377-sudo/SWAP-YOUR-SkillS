import { Calendar, Coins, Crown, Flame, GraduationCap, Lock, Trophy } from 'lucide-react';

const ICON_MAP = {
  calendar: Calendar,
  graduation: GraduationCap,
  flame: Flame,
  coins: Coins,
  crown: Crown,
};

export default function AchievementBadges({ achievements = [] }) {
  const unlockedCount = achievements.filter((a) => a.unlocked).length;

  return (
    <section className="rounded-2xl border border-slate-200/80 bg-white/80 p-5 shadow-sm backdrop-blur-md dark:border-slate-800/80 dark:bg-slate-900/75">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h3 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
            <Trophy className="h-4 w-4 text-amber-500" />
            Achievements
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Saved per member in localStorage
          </p>
        </div>
        <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-700 dark:bg-amber-950/50 dark:text-amber-300">
          {unlockedCount} / {achievements.length} Unlocked
        </span>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {achievements.map((badge) => {
          const Icon = ICON_MAP[badge.icon] || Trophy;
          const pct = Math.min(100, Math.round((badge.progress / badge.target) * 100));

          return (
            <div
              key={badge.id}
              className={`relative flex flex-col justify-between rounded-xl border p-3.5 transition ${
                badge.unlocked
                  ? 'border-amber-300/80 bg-gradient-to-br from-amber-50/90 via-white to-brand-50/50 shadow-sm dark:border-amber-700/70 dark:from-amber-950/30 dark:via-slate-900 dark:to-brand-950/20'
                  : 'border-slate-200 bg-slate-50/70 opacity-80 dark:border-slate-800 dark:bg-slate-800/50'
              }`}
            >
              <div>
                <div className="flex items-center justify-between">
                  <div
                    className={`flex h-9 w-9 items-center justify-center rounded-xl ${
                      badge.unlocked
                        ? 'bg-gradient-to-br from-amber-400 to-orange-500 text-white shadow-sm'
                        : 'bg-slate-200 text-slate-500 dark:bg-slate-700 dark:text-slate-400'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  {!badge.unlocked && <Lock className="h-3.5 w-3.5 text-slate-400" />}
                </div>

                <h4 className="mt-2.5 text-xs font-bold text-slate-900 dark:text-white">
                  {badge.title}
                </h4>
                <p className="mt-0.5 text-[11px] leading-snug text-slate-500 dark:text-slate-400">
                  {badge.description}
                </p>
              </div>

              <div className="mt-3">
                <div className="mb-1 flex items-center justify-between text-[10px] font-semibold">
                  <span
                    className={
                      badge.unlocked
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-slate-500 dark:text-slate-400'
                    }
                  >
                    {badge.unlocked ? 'Unlocked' : `${badge.progress}/${badge.target}`}
                  </span>
                  <span>{pct}%</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      badge.unlocked ? 'bg-emerald-500' : 'bg-brand-500'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
