import { CalendarCheck, Download } from 'lucide-react';
import { useMemo, useState } from 'react';
import EmptyState from '../components/EmptyState';
import SessionCard from '../components/SessionCard';
import { useSkillSwap } from '../context/SkillSwapContext';
import { buildSessionsCsv } from '../services/analyticsService';
import { downloadCsvFile } from '../utils/csvExport';

const STATUS_TABS = ['All', 'Booked', 'Completed', 'Cancelled'];

export default function MySessions({ onNavigateTab }) {
  const {
    users,
    offers,
    bookings,
    ratings,
    now,
    currentUser,
    cancelSession,
    submitRating,
    addToast,
  } = useSkillSwap();

  const handleExportSessionsCsv = () => {
    const allUserSessions = bookings.filter(
      (b) => b.learnerId === currentUser.id || b.mentorId === currentUser.id
    );
    if (allUserSessions.length === 0) {
      addToast('No session history to export yet.', 'info');
      return;
    }
    const csv = buildSessionsCsv(currentUser, bookings, offers, users);
    downloadCsvFile(`swapyourskill-sessions-${currentUser.id}.csv`, csv);
    addToast('Session history exported as CSV.', 'success');
  };

  const [statusFilter, setStatusFilter] = useState('All');

  const userBookings = useMemo(() => {
    return bookings
      .filter((b) => b.learnerId === currentUser.id)
      .map((booking) => {
        const offer = offers.find((o) => o.id === booking.offerId);
        const slot = offer?.slots?.find((s) => s.id === booking.slotId);
        const mentor = users.find((u) => u.id === booking.mentorId);
        const existingRating = ratings.find((r) => r.bookingId === booking.id);
        return {
          booking,
          offer,
          slot,
          mentorName: mentor?.name || offer?.mentorName || 'Mentor',
          existingRating,
        };
      })
      .sort((a, b) => {
        const timeA = a.slot ? new Date(a.slot.startTime).getTime() : 0;
        const timeB = b.slot ? new Date(b.slot.startTime).getTime() : 0;
        return timeA - timeB;
      });
  }, [bookings, offers, users, ratings, currentUser.id]);

  const filteredBookings = useMemo(() => {
    if (statusFilter === 'All') return userBookings;
    return userBookings.filter((item) => item.booking.status === statusFilter);
  }, [userBookings, statusFilter]);

  const counts = useMemo(
    () => ({
      All: userBookings.length,
      Booked: userBookings.filter((b) => b.booking.status === 'Booked').length,
      Completed: userBookings.filter((b) => b.booking.status === 'Completed').length,
      Cancelled: userBookings.filter((b) => b.booking.status === 'Cancelled').length,
    }),
    [userBookings]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            My Learning Sessions
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Track active bookings ({counts.Booked}/3 limit), cancel with the 2-hour refund rule, or
            rate completed sessions.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap gap-1.5 rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900">
            {STATUS_TABS.map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setStatusFilter(tab)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  statusFilter === tab
                    ? 'bg-brand-600 text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                {tab} ({counts[tab]})
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleExportSessionsCsv}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
        </div>
      </div>

      {filteredBookings.length === 0 ? (
        <EmptyState
          icon={CalendarCheck}
          title={
            statusFilter === 'All'
              ? 'No sessions booked yet'
              : `No ${statusFilter.toLowerCase()} sessions`
          }
          description="Explore the Skill Marketplace to book your next 1-on-1 peer learning session."
          actionLabel="Browse Marketplace"
          onAction={() => onNavigateTab('marketplace')}
        />
      ) : (
        <div className="space-y-4">
          {filteredBookings.map(({ booking, offer, slot, mentorName, existingRating }) => (
            <SessionCard
              key={booking.id}
              booking={booking}
              offer={offer}
              slot={slot}
              mentorName={mentorName}
              existingRating={existingRating}
              now={now}
              onCancel={cancelSession}
              onRate={submitRating}
            />
          ))}
        </div>
      )}
    </div>
  );
}
