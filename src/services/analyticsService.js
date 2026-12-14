import { ALLOWED_CATEGORIES } from '../utils/validators';
import { getOpenSlotsCount } from './offerService';
import { getUserBalance, getWalletSummary } from './walletService';

/**
 * Computes Dashboard KPI stats for the active member.
 */
export function getDashboardStats(user, state) {
  if (!user) {
    return {
      currentCredits: 0,
      activeBookings: 0,
      completedSessions: 0,
      completedAsLearner: 0,
      completedAsMentor: 0,
      creditsEarned: 0,
      creditsSpent: 0,
    };
  }

  const bookings = state.bookings || [];
  const ledger = state.ledger || [];
  const summary = getWalletSummary(user, ledger);

  const activeBookings = bookings.filter(
    (b) => b.learnerId === user.id && b.status === 'Booked'
  ).length;

  const completedAsLearner = bookings.filter(
    (b) => b.learnerId === user.id && b.status === 'Completed'
  ).length;
  const completedAsMentor = bookings.filter(
    (b) => b.mentorId === user.id && b.status === 'Completed'
  ).length;

  return {
    currentCredits: getUserBalance(user, ledger),
    activeBookings,
    completedSessions: completedAsLearner + completedAsMentor,
    completedAsLearner,
    completedAsMentor,
    creditsEarned: summary.totalEarned,
    creditsSpent: summary.totalSpent,
  };
}

/**
 * Computes platform-wide analytics and Recharts dataset series.
 */
export function getGlobalAnalytics(state) {
  const users = state.users || [];
  const offers = state.offers || [];
  const bookings = state.bookings || [];
  const ledger = state.ledger || [];

  const activeCount = bookings.filter((b) => b.status === 'Booked').length;
  const completedCount = bookings.filter((b) => b.status === 'Completed').length;
  const cancelledCount = bookings.filter((b) => b.status === 'Cancelled').length;

  const totalCreditsExchanged = bookings
    .filter((b) => b.status !== 'Cancelled')
    .reduce((sum, b) => sum + Number(b.creditCost || 0), 0);

  const creditsByMemberData = users.map((user) => {
    const summary = getWalletSummary(user, ledger);
    return {
      member: user.name.split(' ')[0],
      balance: summary.balance,
      earned: summary.totalEarned,
      spent: summary.totalSpent,
      refunded: summary.totalRefunded,
    };
  });

  const categoryMap = new Map();
  ALLOWED_CATEGORIES.forEach((cat) => {
    categoryMap.set(cat, { category: cat, offers: 0, bookings: 0 });
  });

  offers.forEach((offer) => {
    const existing = categoryMap.get(offer.category) || {
      category: offer.category,
      offers: 0,
      bookings: 0,
    };
    existing.offers += 1;
    categoryMap.set(offer.category, existing);
  });

  bookings.forEach((booking) => {
    if (booking.status === 'Cancelled') return;
    const offer = offers.find((o) => o.id === booking.offerId);
    if (!offer) return;
    const existing = categoryMap.get(offer.category) || {
      category: offer.category,
      offers: 0,
      bookings: 0,
    };
    existing.bookings += 1;
    categoryMap.set(offer.category, existing);
  });

  const categoryPopularityData = Array.from(categoryMap.values()).sort(
    (a, b) => b.bookings - a.bookings || b.offers - a.offers
  );

  const mostPopularCategory =
    categoryPopularityData.length > 0 ? categoryPopularityData[0].category : 'Programming';

  const bookingStatusData = [
    { name: 'Active', count: activeCount, fill: '#6366f1' },
    { name: 'Completed', count: completedCount, fill: '#10b981' },
    { name: 'Cancelled', count: cancelledCount, fill: '#94a3b8' },
  ];

  return {
    totalCreditsExchanged,
    mostPopularCategory,
    totalCompletedSessions: completedCount,
    activeCount,
    completedCount,
    cancelledCount,
    bookingStatusData,
    categoryPopularityData,
    creditsByMemberData,
  };
}

/**
 * Recommends open offers ranked by the user's frequently booked categories and rating.
 */
export function getPersonalizedRecommendations(offers = [], bookings = [], userId, now = new Date()) {
  const userBookings = bookings.filter((b) => b.learnerId === userId);
  const categoryFrequency = new Map();

  userBookings.forEach((b) => {
    const offer = offers.find((o) => o.id === b.offerId);
    if (offer) {
      categoryFrequency.set(offer.category, (categoryFrequency.get(offer.category) || 0) + 1);
    }
  });

  const activeBookedOfferIds = new Set(
    userBookings.filter((b) => b.status === 'Booked').map((b) => b.offerId)
  );

  const candidates = offers
    .filter(
      (offer) =>
        offer.mentorId !== userId &&
        getOpenSlotsCount(offer, now) > 0 &&
        !activeBookedOfferIds.has(offer.id)
    )
    .map((offer) => {
      const freq = categoryFrequency.get(offer.category) || 0;
      const reason =
        freq > 0
          ? `Popular in ${offer.category} (${freq} prior booking${freq === 1 ? '' : 's'})`
          : offer.ratingCount > 0
          ? `Top-rated peer skill (${offer.averageRating.toFixed(1)}★)`
          : 'Freshly listed peer offer';
      return { offer, freq, reason };
    })
    .sort(
      (a, b) =>
        b.freq - a.freq ||
        b.offer.averageRating - a.offer.averageRating ||
        a.offer.creditCost - b.offer.creditCost
    );

  return candidates.slice(0, 3);
}

function isSameLocalDay(dateA, dateB) {
  return (
    dateA.getFullYear() === dateB.getFullYear() &&
    dateA.getMonth() === dateB.getMonth() &&
    dateA.getDate() === dateB.getDate()
  );
}

/**
 * Builds upcoming and today's calendar sessions for the active user (learning + teaching).
 */
export function getUserCalendarSessions(bookings = [], offers = [], users = [], userId, now = new Date()) {
  const today = new Date(now);

  return bookings
    .filter(
      (b) =>
        (b.learnerId === userId || b.mentorId === userId) &&
        b.status !== 'Cancelled'
    )
    .map((booking) => {
      const offer = offers.find((o) => o.id === booking.offerId);
      const slot = offer?.slots?.find((s) => s.id === booking.slotId);
      if (!offer || !slot) return null;

      const startDate = new Date(slot.startTime);
      const isToday = isSameLocalDay(startDate, today);
      const isUpcoming = startDate.getTime() >= today.getTime() - 60 * 60 * 1000;
      if (!isToday && !isUpcoming && booking.status !== 'Booked') return null;

      const isLearning = booking.learnerId === userId;
      const counterpartId = isLearning ? booking.mentorId : booking.learnerId;
      const counterpart = users.find((u) => u.id === counterpartId);

      return {
        booking,
        offer,
        slot,
        startDate,
        isToday,
        role: isLearning ? 'Learning' : 'Teaching',
        counterpartName: counterpart?.name || 'Peer Member',
      };
    })
    .filter(Boolean)
    .sort((a, b) => a.startDate.getTime() - b.startDate.getTime());
}

/**
 * Exports a user's complete session history (learning + teaching) as CSV.
 */
export function buildSessionsCsv(user, bookings = [], offers = [], users = []) {
  const header = [
    'Booking ID',
    'Role',
    'Skill',
    'Category',
    'Level',
    'Counterpart',
    'Scheduled Time',
    'Credits',
    'Status',
    'Created At',
  ];

  const userBookings = bookings.filter(
    (b) => b.learnerId === user?.id || b.mentorId === user?.id
  );

  const rows = userBookings.map((booking) => {
    const offer = offers.find((o) => o.id === booking.offerId);
    const slot = offer?.slots?.find((s) => s.id === booking.slotId);
    const isLearning = booking.learnerId === user?.id;
    const counterpartId = isLearning ? booking.mentorId : booking.learnerId;
    const counterpart = users.find((u) => u.id === counterpartId);

    const cols = [
      booking.id,
      isLearning ? 'Learner' : 'Mentor',
      offer?.title || booking.offerId,
      offer?.category || '',
      offer?.level || '',
      counterpart?.name || counterpartId,
      slot?.startTime ? new Date(slot.startTime).toISOString() : '',
      booking.creditCost,
      booking.status,
      booking.createdAt ? new Date(booking.createdAt).toISOString() : '',
    ];

    return cols.map((col) => `"${String(col).replace(/"/g, '""')}"`).join(',');
  });

  return [header.join(','), ...rows].join('\n');
}
