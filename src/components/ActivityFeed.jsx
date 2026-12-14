import {
  Activity,
  BookOpen,
  CheckCircle2,
  PlusCircle,
  RotateCcw,
  Star,
} from 'lucide-react';
import EmptyState from './EmptyState';

const EVENT_CONFIG = {
  booking: {
    icon: BookOpen,
    badge: 'bg-brand-100 text-brand-600 dark:bg-brand-950/60 dark:text-brand-400',
    label: 'Booking',
  },
  completed: {
    icon: CheckCircle2,
    badge: 'bg-emerald-100 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400',
    label: 'Completed',
  },
  refund: {
    icon: RotateCcw,
    badge: 'bg-amber-100 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400',
    label: 'Refund',
  },
  offer_created: {
    icon: PlusCircle,
    badge: 'bg-sky-100 text-sky-600 dark:bg-sky-950/60 dark:text-sky-400',
    label: 'New Offer',
  },
  rating: {
    icon: Star,
    badge: 'bg-yellow-100 text-yellow-600 dark:bg-yellow-950/60 dark:text-yellow-400',
    label: 'Rating',
  },
};

export default function ActivityFeed({ activities = [], onNavigateTab }) {
  return (
    <section className="rounded-2xl border border-slate-200/80 bg-white/80 p-5 shadow-sm backdrop-blur-md dark:border-slate-800/80 dark:bg-slate-900/75">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h3 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
            <Activity className="h-4 w-4 text-brand-500" />
            Live Activity Feed
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Recent bookings, completions, refunds, offers, and ratings
          </p>
        </div>
        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
          {activities.length} events
        </span>
      </div>

      {activities.length === 0 ? (
        <EmptyState
          icon={Activity}
          title="No recent activity yet"
          description="Actions like booking a skill, publishing an offer, cancelling, or rating will stream here in real time."
          actionLabel="Browse Marketplace"
          onAction={() => onNavigateTab('marketplace')}
          secondaryActionLabel="Open Mentor Desk"
          onSecondaryAction={() => onNavigateTab('mentor')}
        />
      ) : (
        <ul className="max-h-80 space-y-2.5 overflow-y-auto pr-1">
          {activities.slice(0, 12).map((item) => {
            const cfg = EVENT_CONFIG[item.type] || EVENT_CONFIG.booking;
            const Icon = cfg.icon;
            return (
              <li
                key={item.id}
                className="flex items-start gap-3 rounded-xl border border-slate-100 bg-slate-50/60 p-3 dark:border-slate-800 dark:bg-slate-800/40"
              >
                <div className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${cfg.badge}`}>
                  <Icon className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-slate-900 dark:text-white">{item.title}</p>
                  <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                    {item.meta}
                  </p>
                </div>
                <span className="shrink-0 text-[10px] font-medium text-slate-400">
                  {new Date(item.date).toLocaleTimeString(undefined, {
                    hour: 'numeric',
                    minute: '2-digit',
                  })}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
