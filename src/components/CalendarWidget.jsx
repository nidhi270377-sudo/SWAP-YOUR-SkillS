import { ArrowRight, CalendarDays, Clock, Sparkles } from 'lucide-react';
import { useMemo, useState } from 'react';
import EmptyState from './EmptyState';

function toDayKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(
    date.getDate()
  ).padStart(2, '0')}`;
}

export default function CalendarWidget({ sessions = [], now = new Date(), onNavigateTab }) {
  const [selectedDayKey, setSelectedDayKey] = useState('all');

  const sevenDays = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(now);
      d.setDate(d.getDate() + i);
      const key = toDayKey(d);
      const count = sessions.filter((s) => toDayKey(s.startDate) === key).length;
      return {
        date: d,
        key,
        isToday: i === 0,
        weekday: d.toLocaleDateString(undefined, { weekday: 'short' }),
        dayNum: d.getDate(),
        count,
      };
    });
  }, [now, sessions]);

  const displayedSessions = useMemo(() => {
    if (selectedDayKey === 'all') return sessions;
    return sessions.filter((s) => toDayKey(s.startDate) === selectedDayKey);
  }, [sessions, selectedDayKey]);

  const todayCount = sevenDays[0]?.count || 0;

  return (
    <section className="rounded-2xl border border-slate-200/80 bg-white/80 p-5 shadow-sm backdrop-blur-md dark:border-slate-800/80 dark:bg-slate-900/75">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
            <CalendarDays className="h-4 w-4 text-brand-500" />
            Session Calendar (Next 7 Days)
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {todayCount > 0
              ? `${todayCount} session${todayCount === 1 ? '' : 's'} scheduled for today`
              : 'No sessions scheduled for today'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setSelectedDayKey('all')}
          className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
            selectedDayKey === 'all'
              ? 'bg-brand-600 text-white'
              : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
          }`}
        >
          All Upcoming ({sessions.length})
        </button>
      </div>

      {/* 7-Day Interactive Strip */}
      <div className="mb-4 grid grid-cols-7 gap-1.5 sm:gap-2">
        {sevenDays.map((day) => {
          const isSelected = selectedDayKey === day.key;
          return (
            <button
              key={day.key}
              type="button"
              onClick={() => setSelectedDayKey(isSelected ? 'all' : day.key)}
              className={`relative flex flex-col items-center rounded-xl border p-2 text-center transition ${
                isSelected
                  ? 'border-brand-600 bg-brand-600 text-white shadow-sm'
                  : day.isToday
                  ? 'border-brand-300 bg-brand-50/80 text-brand-900 dark:border-brand-700 dark:bg-brand-950/50 dark:text-brand-200'
                  : 'border-slate-200 bg-slate-50/70 text-slate-700 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-300'
              }`}
            >
              <span className="text-[10px] font-semibold uppercase opacity-80">{day.weekday}</span>
              <span className="mt-0.5 text-sm font-extrabold">{day.dayNum}</span>
              {day.isToday && (
                <span
                  className={`mt-0.5 rounded px-1 text-[9px] font-bold uppercase ${
                    isSelected
                      ? 'bg-white/20 text-white'
                      : 'bg-brand-600 text-white'
                  }`}
                >
                  Today
                </span>
              )}
              {day.count > 0 && (
                <span
                  className={`mt-1 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full px-1 text-[10px] font-bold ${
                    isSelected
                      ? 'bg-white text-brand-700'
                      : 'bg-emerald-500 text-white'
                  }`}
                >
                  {day.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Sessions List */}
      {displayedSessions.length === 0 ? (
        <EmptyState
          icon={CalendarDays}
          title={
            selectedDayKey === 'all'
              ? 'Your calendar is open'
              : 'No sessions on this day'
          }
          description="Book a peer skill session or publish a teaching offer to fill your upcoming schedule."
          actionLabel="Explore Marketplace"
          onAction={() => onNavigateTab('marketplace')}
          secondaryActionLabel={selectedDayKey !== 'all' ? 'Show All Upcoming' : undefined}
          onSecondaryAction={selectedDayKey !== 'all' ? () => setSelectedDayKey('all') : undefined}
        />
      ) : (
        <div className="space-y-2.5">
          {displayedSessions.map(({ booking, offer, startDate, isToday, role, counterpartName }) => {
            const targetTab = role === 'Learning' ? 'sessions' : 'mentor';
            return (
              <button
                key={booking.id}
                type="button"
                onClick={() => onNavigateTab(targetTab)}
                className={`group flex w-full items-center justify-between gap-3 rounded-xl border p-3 text-left transition hover:shadow-sm ${
                  isToday
                    ? 'border-brand-300 bg-gradient-to-r from-brand-50/90 to-white dark:border-brand-800 dark:from-brand-950/50 dark:to-slate-900'
                    : 'border-slate-200 bg-white hover:border-brand-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-brand-700'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {isToday && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-brand-600 px-2 py-0.5 text-[10px] font-bold uppercase text-white">
                        <Sparkles className="h-2.5 w-2.5" />
                        Today
                      </span>
                    )}
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                        role === 'Learning'
                          ? 'bg-sky-100 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300'
                          : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                      }`}
                    >
                      {role}
                    </span>
                    <span className="font-mono text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                      {booking.id}
                    </span>
                  </div>
                  <p className="mt-1 truncate text-sm font-bold text-slate-900 dark:text-white">
                    {offer.title}
                  </p>
                  <p className="mt-0.5 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="flex items-center gap-1">
                      <Clock className="h-3 w-3 text-brand-500" />
                      {startDate.toLocaleString(undefined, {
                        weekday: 'short',
                        month: 'short',
                        day: 'numeric',
                        hour: 'numeric',
                        minute: '2-digit',
                      })}
                    </span>
                    <span>• with {counterpartName}</span>
                  </p>
                </div>

                <div className="flex items-center gap-1 text-xs font-semibold text-brand-600 opacity-80 transition group-hover:translate-x-0.5 group-hover:opacity-100 dark:text-brand-400">
                  <span>Details</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </div>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
