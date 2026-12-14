import { motion } from 'framer-motion';
import {
  ArrowDownRight,
  ArrowUpRight,
  BarChart2,
  CalendarCheck,
  CheckCircle2,
  Coins,
  Download,
  Sparkles,
  Star,
  TrendingUp,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import AchievementBadges from '../components/AchievementBadges';
import ActivityFeed from '../components/ActivityFeed';
import AnalyticsCharts from '../components/AnalyticsCharts';
import BookingModal from '../components/BookingModal';
import CalendarWidget from '../components/CalendarWidget';
import EmptyState from '../components/EmptyState';
import MentorLeaderboard from '../components/MentorLeaderboard';
import { useSkillSwap } from '../context/SkillSwapContext';
import {
  buildSessionsCsv,
  getDashboardStats,
  getGlobalAnalytics,
  getPersonalizedRecommendations,
  getUserCalendarSessions,
} from '../services/analyticsService';
import { getMentorLeaderboard } from '../services/bookingService';
import { buildLedgerCsv } from '../services/walletService';
import { downloadCsvFile } from '../utils/csvExport';

const cardVariants = {
  hidden: { opacity: 0, y: 14 },
  visible: (idx) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.28, delay: idx * 0.04 },
  }),
};

export default function Dashboard({ onNavigateTab }) {
  const {
    users,
    offers,
    bookings,
    ledger,
    activities,
    now,
    darkMode,
    currentUser,
    currentUserLedger,
    currentUserAchievements,
    addToast,
  } = useSkillSwap();

  const [selectedOffer, setSelectedOffer] = useState(null);

  const stats = useMemo(
    () => getDashboardStats(currentUser, { bookings, ledger }),
    [currentUser, bookings, ledger]
  );

  const analytics = useMemo(
    () => getGlobalAnalytics({ users, offers, bookings, ledger }),
    [users, offers, bookings, ledger]
  );

  const recommendations = useMemo(
    () => getPersonalizedRecommendations(offers, bookings, currentUser.id, now),
    [offers, bookings, currentUser.id, now]
  );

  const topMentors = useMemo(
    () => getMentorLeaderboard(users, bookings, offers).slice(0, 5),
    [users, bookings, offers]
  );

  const calendarSessions = useMemo(
    () => getUserCalendarSessions(bookings, offers, users, currentUser.id, now),
    [bookings, offers, users, currentUser.id, now]
  );

  const handleExportLedger = () => {
    if (currentUserLedger.length === 0) {
      addToast('No ledger entries to export yet.', 'info');
      return;
    }
    const csv = buildLedgerCsv(currentUser, currentUserLedger, bookings, offers);
    downloadCsvFile(`swapyourskill-ledger-${currentUser.id}.csv`, csv);
    addToast('Wallet ledger exported as CSV.', 'success');
  };

  const handleExportSessions = () => {
    const userSessions = bookings.filter(
      (b) => b.learnerId === currentUser.id || b.mentorId === currentUser.id
    );
    if (userSessions.length === 0) {
      addToast('No sessions in your history to export yet.', 'info');
      return;
    }
    const csv = buildSessionsCsv(currentUser, bookings, offers, users);
    downloadCsvFile(`swapyourskill-sessions-${currentUser.id}.csv`, csv);
    addToast('Session history exported as CSV.', 'success');
  };

  const statCards = [
    {
      label: 'Current Credits',
      value: `${stats.currentCredits} cr`,
      sub: 'Live reconciled balance',
      icon: Coins,
      gradient: 'from-brand-500 to-brand-700',
    },
    {
      label: 'Active Bookings',
      value: `${stats.activeBookings}/3`,
      sub: 'Max 3 active slots',
      icon: CalendarCheck,
      gradient: 'from-sky-500 to-blue-600',
    },
    {
      label: 'Completed Sessions',
      value: stats.completedSessions,
      sub: `${stats.completedAsLearner} learned • ${stats.completedAsMentor} taught`,
      icon: CheckCircle2,
      gradient: 'from-emerald-500 to-teal-600',
    },
    {
      label: 'Credits Earned',
      value: `+${stats.creditsEarned} cr`,
      sub: 'From completed teaching',
      icon: ArrowUpRight,
      gradient: 'from-amber-500 to-orange-600',
    },
    {
      label: 'Credits Spent',
      value: `-${stats.creditsSpent} cr`,
      sub: 'Across booked sessions',
      icon: ArrowDownRight,
      gradient: 'from-rose-500 to-pink-600',
    },
  ];

  return (
    <div className="space-y-7">
      {/* Top Welcome Hero + Quick CSV Exports */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-600 via-brand-700 to-slate-900 p-6 text-white shadow-lg sm:p-7"
      >
        <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-white/10 blur-3xl" />
        <div className="relative flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur-md">
              <Sparkles className="h-3.5 w-3.5" />
              SwapYourSkill Dashboard • {currentUser.role}
            </span>
            <h2 className="mt-3 text-2xl font-extrabold tracking-tight sm:text-3xl">
              Welcome back, {currentUser.name}
            </h2>
            <p className="mt-1 max-w-2xl text-sm text-brand-100">
              Monitor your time credits, discover personalized peer recommendations, inspect
              platform analytics, and track your upcoming schedule.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleExportLedger}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/25 bg-white/15 px-3.5 py-2 text-xs font-semibold text-white backdrop-blur-md transition hover:bg-white/25"
            >
              <Download className="h-3.5 w-3.5" />
              Export Wallet CSV
            </button>
            <button
              type="button"
              onClick={handleExportSessions}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/25 bg-white/15 px-3.5 py-2 text-xs font-semibold text-white backdrop-blur-md transition hover:bg-white/25"
            >
              <Download className="h-3.5 w-3.5" />
              Export Sessions CSV
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab('marketplace')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2 text-xs font-bold text-brand-700 shadow-sm transition hover:bg-brand-50"
            >
              Browse Marketplace
            </button>
          </div>
        </div>
      </motion.section>

      {/* 1. Stats Cards */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {statCards.map((card, idx) => {
          const Icon = card.icon;
          return (
            <motion.div
              key={card.label}
              custom={idx}
              initial="hidden"
              animate="visible"
              variants={cardVariants}
              whileHover={{ y: -3 }}
              className="rounded-2xl border border-slate-200/80 bg-white/80 p-4 shadow-sm backdrop-blur-md dark:border-slate-800/80 dark:bg-slate-900/75"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  {card.label}
                </span>
                <div
                  className={`flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-sm ${card.gradient}`}
                >
                  <Icon className="h-4 w-4" />
                </div>
              </div>
              <p className="mt-2.5 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                {card.value}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">{card.sub}</p>
            </motion.div>
          );
        })}
      </section>

      {/* 2. Personalized Recommendations + 3. Top 5 Mentor Leaderboard */}
      <section className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-200/80 bg-white/80 p-5 shadow-sm backdrop-blur-md dark:border-slate-800/80 dark:bg-slate-900/75 lg:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
                <TrendingUp className="h-4 w-4 text-brand-500" />
                Recommended For You
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Tailored from your booking history and top-rated peer mentors
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('marketplace')}
              className="text-xs font-semibold text-brand-600 hover:underline dark:text-brand-400"
            >
              View all →
            </button>
          </div>

          {recommendations.length === 0 ? (
            <EmptyState
              icon={Sparkles}
              title="No new recommendations right now"
              description="You have explored available offers or can create your own skill listing in Mentor Desk."
              actionLabel="Go to Marketplace"
              onAction={() => onNavigateTab('marketplace')}
            />
          ) : (
            <div className="grid gap-3 sm:grid-cols-3">
              {recommendations.map(({ offer, reason }) => (
                <motion.button
                  key={offer.id}
                  type="button"
                  whileHover={{ y: -2 }}
                  onClick={() => setSelectedOffer(offer)}
                  className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white/90 p-4 text-left shadow-sm transition hover:border-brand-400 hover:shadow dark:border-slate-800 dark:bg-slate-900 dark:hover:border-brand-600"
                >
                  <div>
                    <div className="flex items-center justify-between gap-1">
                      <span className="rounded bg-brand-50 px-2 py-0.5 text-[10px] font-bold uppercase text-brand-700 dark:bg-brand-950/60 dark:text-brand-300">
                        {offer.category}
                      </span>
                      <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                        {offer.creditCost} cr
                      </span>
                    </div>
                    <h4 className="mt-2 line-clamp-2 text-sm font-bold text-slate-900 dark:text-white">
                      {offer.title}
                    </h4>
                    <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                      by {offer.mentorName}
                    </p>
                  </div>

                  <div className="mt-3 border-t border-slate-100 pt-2 dark:border-slate-800">
                    <p className="line-clamp-1 text-[10px] font-medium text-brand-600 dark:text-brand-400">
                      {reason}
                    </p>
                    <p className="mt-1 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                      <span>{offer.duration}m</span>
                      <span className="flex items-center gap-1 font-bold text-amber-500">
                        <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                        {offer.ratingCount > 0 ? offer.averageRating.toFixed(1) : 'New'}
                      </span>
                    </p>
                  </div>
                </motion.button>
              ))}
            </div>
          )}
        </div>

        {/* Mentor Leaderboard (Top 5) */}
        <div className="lg:col-span-5">
          <MentorLeaderboard mentors={topMentors} />
        </div>
      </section>

      {/* 5. Analytics Section (KPI Highlights + Recharts) */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
              <BarChart2 className="h-4 w-4 text-brand-500" />
              Platform Analytics
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Real-time exchange volume and category demand across SwapYourSkill
            </p>
          </div>
          <div className="flex flex-wrap gap-2 text-xs">
            <span className="rounded-xl border border-slate-200 bg-white/80 px-3 py-1.5 font-semibold text-slate-700 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/75 dark:text-slate-200">
              Total Credits Exchanged:{' '}
              <strong className="text-brand-600 dark:text-brand-400">
                {analytics.totalCreditsExchanged} cr
              </strong>
            </span>
            <span className="rounded-xl border border-slate-200 bg-white/80 px-3 py-1.5 font-semibold text-slate-700 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/75 dark:text-slate-200">
              Most Popular Category:{' '}
              <strong className="text-emerald-600 dark:text-emerald-400">
                {analytics.mostPopularCategory}
              </strong>
            </span>
            <span className="rounded-xl border border-slate-200 bg-white/80 px-3 py-1.5 font-semibold text-slate-700 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/75 dark:text-slate-200">
              Total Completed Sessions:{' '}
              <strong className="text-amber-600 dark:text-amber-400">
                {analytics.totalCompletedSessions}
              </strong>
            </span>
          </div>
        </div>

        <AnalyticsCharts
          analytics={analytics}
          darkMode={darkMode}
          onNavigateTab={onNavigateTab}
        />
      </section>

      {/* 6. Calendar View + 4. Activity Feed */}
      <section className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <CalendarWidget
            sessions={calendarSessions}
            now={now}
            onNavigateTab={onNavigateTab}
          />
        </div>
        <div className="lg:col-span-5">
          <ActivityFeed activities={activities} onNavigateTab={onNavigateTab} />
        </div>
      </section>

      {/* 7. Achievement System */}
      <AchievementBadges achievements={currentUserAchievements} />

      {/* Quick Booking Modal from Recommendations */}
      {selectedOffer && (
        <BookingModal
          offer={selectedOffer}
          onClose={() => setSelectedOffer(null)}
          onGoToSessions={() => onNavigateTab('sessions')}
        />
      )}
    </div>
  );
}
