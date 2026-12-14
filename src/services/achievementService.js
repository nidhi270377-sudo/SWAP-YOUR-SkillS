export const ACHIEVEMENT_DEFINITIONS = [
  {
    id: 'first_booking',
    title: 'First Booking',
    description: 'Book your first peer learning session.',
    icon: 'calendar',
    target: 1,
  },
  {
    id: 'first_teaching',
    title: 'First Teaching Session',
    description: 'Complete your first session as a mentor.',
    icon: 'graduation',
    target: 1,
  },
  {
    id: 'five_sessions',
    title: '5 Sessions Completed',
    description: 'Complete 5 total sessions (learning or teaching).',
    icon: 'flame',
    target: 5,
  },
  {
    id: 'ten_credits_earned',
    title: '10 Credits Earned',
    description: 'Earn 10 or more time credits by mentoring peers.',
    icon: 'coins',
    target: 10,
  },
  {
    id: 'top_rated_mentor',
    title: 'Top Rated Mentor',
    description: 'Complete a teaching session while holding a 4.5+ rating.',
    icon: 'crown',
    target: 1,
  },
];

/**
 * Evaluates achievement progress and unlocks newly earned achievements for a user.
 */
export function evaluateUserAchievements(
  userId,
  state,
  existingMap = {},
  now = new Date()
) {
  const bookings = state.bookings || [];
  const offers = state.offers || [];
  const ledger = state.ledger || [];

  const learnerBookings = bookings.filter((b) => b.learnerId === userId);
  const mentorCompleted = bookings.filter(
    (b) => b.mentorId === userId && b.status === 'Completed'
  );
  const totalCompleted = bookings.filter(
    (b) => (b.learnerId === userId || b.mentorId === userId) && b.status === 'Completed'
  ).length;

  const creditsEarned = ledger
    .filter((e) => e.userId === userId && e.type === 'earning')
    .reduce((sum, e) => sum + Number(e.amount || 0), 0);

  const mentorOffers = offers.filter((o) => o.mentorId === userId && o.ratingCount > 0);
  const totalRatingWeight = mentorOffers.reduce((sum, o) => sum + o.ratingCount, 0);
  const avgMentorRating =
    totalRatingWeight > 0
      ? mentorOffers.reduce((sum, o) => sum + o.averageRating * o.ratingCount, 0) /
        totalRatingWeight
      : 0;

  const progressMap = {
    first_booking: learnerBookings.length,
    first_teaching: mentorCompleted.length,
    five_sessions: totalCompleted,
    ten_credits_earned: creditsEarned,
    top_rated_mentor: mentorCompleted.length >= 1 && avgMentorRating >= 4.5 ? 1 : 0,
  };

  const previouslyUnlocked = Array.isArray(existingMap[userId]) ? existingMap[userId] : [];
  const unlockedById = new Map(previouslyUnlocked.map((item) => [item.id, item]));
  const newlyUnlocked = [];
  const timestamp = new Date(now).toISOString();

  const evaluated = ACHIEVEMENT_DEFINITIONS.map((def) => {
    const progress = progressMap[def.id] || 0;
    const isConditionMet = progress >= def.target;
    const existingRecord = unlockedById.get(def.id);

    if (existingRecord) {
      return {
        ...def,
        unlocked: true,
        unlockedAt: existingRecord.unlockedAt,
        progress: Math.min(progress, def.target),
      };
    }

    if (isConditionMet) {
      const record = { id: def.id, title: def.title, unlockedAt: timestamp };
      unlockedById.set(def.id, record);
      newlyUnlocked.push(record);
      return {
        ...def,
        unlocked: true,
        unlockedAt: timestamp,
        progress: def.target,
      };
    }

    return {
      ...def,
      unlocked: false,
      unlockedAt: null,
      progress: Math.min(progress, def.target),
    };
  });

  const updatedUserRecords = Array.from(unlockedById.values());
  const updatedMap = {
    ...existingMap,
    [userId]: updatedUserRecords,
  };

  return {
    evaluated,
    newlyUnlocked,
    updatedMap,
  };
}
