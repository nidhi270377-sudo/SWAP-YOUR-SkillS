import { generateId } from '../utils/generateBookingId';

/**
 * Submits a 1–5 star rating for a completed session (once per booking)
 * and updates the offer's averageRating and ratingCount.
 */
export function submitRating(state, { userId, bookingId, score }, now = new Date()) {
  const numericScore = Number(score);
  if (!Number.isInteger(numericScore) || numericScore < 1 || numericScore > 5) {
    return { success: false, error: 'Rating must be between 1 and 5 stars.' };
  }

  const booking = (state.bookings || []).find((b) => b.id === bookingId);
  if (!booking) {
    return { success: false, error: 'Booking not found.' };
  }

  if (booking.learnerId !== userId) {
    return { success: false, error: 'Only the learner who attended can rate this session.' };
  }

  if (booking.status !== 'Completed') {
    return { success: false, error: 'Only completed sessions can be rated.' };
  }

  const existingRating = (state.ratings || []).find((r) => r.bookingId === bookingId);
  if (existingRating) {
    return { success: false, error: 'You have already rated this session.' };
  }

  const offer = (state.offers || []).find((o) => o.id === booking.offerId);
  if (!offer) {
    return { success: false, error: 'Related offer not found.' };
  }

  const newRating = {
    id: generateId('RAT'),
    bookingId,
    offerId: offer.id,
    userId,
    score: numericScore,
    createdAt: new Date(now).toISOString(),
  };

  const newRatingCount = offer.ratingCount + 1;
  const newAverageRating = Number(
    (((offer.averageRating * offer.ratingCount) + numericScore) / newRatingCount).toFixed(2)
  );

  const updatedOffers = state.offers.map((o) =>
    o.id === offer.id
      ? {
          ...o,
          averageRating: newAverageRating,
          ratingCount: newRatingCount,
        }
      : o
  );

  return {
    success: true,
    rating: newRating,
    ratings: [newRating, ...(state.ratings || [])],
    offers: updatedOffers,
  };
}
