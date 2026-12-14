import { calculateRefund } from '../utils/calculateRefund';
import { generateBookingId } from '../utils/generateBookingId';
import { doTimeSlotsOverlap, isSlotInPast } from '../utils/validators';
import { createLedgerEntry, getUserBalance } from './walletService';

export const MAX_ACTIVE_BOOKINGS = 3;

/** Returns a gentle warning when this booking creates 3+ back-to-back classes. */
export function getContinuousBookingWarning({ state, learnerId, offerId, slotId }) {
  const offers = state.offers || [];
  const offer = offers.find((item) => item.id === offerId);
  const slot = offer?.slots?.find((item) => item.id === slotId);
  if (!offer || !slot) return '';

  const candidate = {
    start: new Date(slot.startTime).getTime(),
    end: new Date(slot.startTime).getTime() + Number(offer.duration) * 60 * 1000,
    isCandidate: true,
  };
  if (!Number.isFinite(candidate.start) || !Number.isFinite(candidate.end)) return '';

  const dayKey = new Date(candidate.start).toDateString();
  const intervals = [candidate];
  for (const booking of state.bookings || []) {
    if (booking.learnerId !== learnerId || booking.status !== 'Booked') continue;
    const bookedOffer = offers.find((item) => item.id === booking.offerId);
    const bookedSlot = bookedOffer?.slots?.find((item) => item.id === booking.slotId);
    if (!bookedOffer || !bookedSlot) continue;

    const start = new Date(bookedSlot.startTime).getTime();
    if (!Number.isFinite(start) || new Date(start).toDateString() !== dayKey) continue;
    intervals.push({
      start,
      end: start + Number(bookedOffer.duration) * 60 * 1000,
      isCandidate: false,
    });
  }

  intervals.sort((a, b) => a.start - b.start);
  let run = [];
  for (const interval of intervals) {
    if (run.length && run[run.length - 1].end !== interval.start) run = [];
    run.push(interval);
    if (run.length >= 3 && run.some((item) => item.isCandidate)) {
      return 'This booking gives you 3 or more classes back-to-back today. Consider taking a break between classes; you can still continue with this booking.';
    }
  }
  return '';
}

/** Returns a schedule conflict independently of other booking constraints. */
export function getBookingScheduleConflict({ state, learnerId, offerId, slotId }) {
  const offers = state.offers || [];
  const bookings = state.bookings || [];
  const offer = offers.find((item) => item.id === offerId);
  const slot = offer?.slots?.find((item) => item.id === slotId);
  if (!offer || !slot) return '';

  const overlapsBooking = (booking) => {
    const activeOffer = offers.find((item) => item.id === booking.offerId);
    const activeSlot = activeOffer?.slots?.find((item) => item.id === booking.slotId);
    return activeOffer && activeSlot && doTimeSlotsOverlap(
      slot.startTime,
      offer.duration,
      activeSlot.startTime,
      activeOffer.duration
    )
      ? activeOffer
      : null;
  };

  const learnerBooking = bookings.find(
    (booking) => booking.learnerId === learnerId && booking.status === 'Booked' && overlapsBooking(booking)
  );
  if (learnerBooking) {
    const activeOffer = overlapsBooking(learnerBooking);
    return `Schedule overlap: this slot overlaps with your "${activeOffer.title}" booking (${learnerBooking.id}).`;
  }

  const mentorBooking = bookings.find(
    (booking) => booking.mentorId === offer.mentorId && booking.status === 'Booked' && overlapsBooking(booking)
  );
  if (mentorBooking) {
    const activeOffer = overlapsBooking(mentorBooking);
    return `Schedule overlap: the mentor already has a "${activeOffer.title}" session at that time. Please choose another slot.`;
  }
  return '';
}

/**
 * Validates all 6 booking constraints before creating a booking:
 * 1. User lacks credits
 * 2. Slot already booked
 * 3. Slot is in the past
 * 4. User already has 3 active bookings
 * 5. User has overlapping booking
 * 6. User is booking own offer
 */
export function validateBooking({ state, learnerId, offerId, slotId, now = new Date() }) {
  const users = state.users || [];
  const offers = state.offers || [];
  const bookings = state.bookings || [];
  const ledger = state.ledger || [];

  const learner = users.find((u) => u.id === learnerId);
  if (!learner) {
    return { valid: false, error: 'Selected member account was not found.' };
  }

  const offer = offers.find((o) => o.id === offerId);
  if (!offer) {
    return { valid: false, error: 'Skill offer was not found.' };
  }

  const slot = (offer.slots || []).find((s) => s.id === slotId);
  if (!slot) {
    return { valid: false, error: 'Selected time slot was not found.' };
  }

  // 6. Block booking own offer
  if (offer.mentorId === learnerId) {
    return { valid: false, error: 'You cannot book your own skill offer.' };
  }

  // 3. Block slot in the past
  if (isSlotInPast(slot.startTime, now)) {
    return { valid: false, error: 'Cannot book a time slot in the past.' };
  }

  // 2. Block slot already booked
  if (slot.isBooked) {
    return { valid: false, error: 'This time slot is already booked by another learner.' };
  }

  // 1. Block insufficient credits
  const currentBalance = getUserBalance(learner, ledger);
  if (currentBalance < offer.creditCost) {
    return {
      valid: false,
      error: `Not enough credits. This session costs ${offer.creditCost} credits, and your balance is ${currentBalance}.`,
    };
  }

  // 4. Block >= 3 active bookings
  const activeBookings = bookings.filter(
    (b) => b.learnerId === learnerId && b.status === 'Booked'
  );
  if (activeBookings.length >= MAX_ACTIVE_BOOKINGS) {
    return {
      valid: false,
      error: `Booking limit reached: you already have ${MAX_ACTIVE_BOOKINGS} active bookings.`,
    };
  }

  // 5. Block overlapping learner or mentor bookings.
  const scheduleConflict = getBookingScheduleConflict({ state, learnerId, offerId, slotId });
  if (scheduleConflict) {
    return { valid: false, error: scheduleConflict };
  }

  return {
    valid: true,
    learner,
    offer,
    slot,
    currentBalance,
  };
}

/**
 * Books a session after validation, deducts credits immediately, and writes a ledger entry.
 */
export function bookSession(state, { learnerId, offerId, slotId, now = new Date() }) {
  const validation = validateBooking({ state, learnerId, offerId, slotId, now });
  if (!validation.valid) {
    return { success: false, error: validation.error };
  }

  const { offer, slot } = validation;
  const bookingId = generateBookingId(state.bookings || []);
  const timestamp = new Date(now).toISOString();

  const newBooking = {
    id: bookingId,
    learnerId,
    mentorId: offer.mentorId,
    offerId: offer.id,
    slotId: slot.id,
    creditCost: offer.creditCost,
    status: 'Booked',
    createdAt: timestamp,
  };

  const updatedOffers = state.offers.map((o) =>
    o.id === offer.id
      ? {
          ...o,
          slots: o.slots.map((s) => (s.id === slot.id ? { ...s, isBooked: true } : s)),
        }
      : o
  );

  const ledgerEntry = createLedgerEntry({
    userId: learnerId,
    bookingId,
    type: 'booking',
    amount: -offer.creditCost,
    note: `Booked "${offer.title}" with ${offer.mentorName}`,
    date: timestamp,
  });

  return {
    success: true,
    booking: newBooking,
    ledgerEntry,
    offers: updatedOffers,
    bookings: [newBooking, ...(state.bookings || [])],
    ledger: [ledgerEntry, ...(state.ledger || [])],
  };
}

/**
 * Cancels a Booked session, applies the 2-hour refund rule, frees the slot,
 * and records a refund ledger entry.
 */
export function cancelSession(state, { userId, bookingId, now = new Date() }) {
  const booking = (state.bookings || []).find((b) => b.id === bookingId);
  if (!booking) {
    return { success: false, error: 'Booking not found.' };
  }

  if (booking.learnerId !== userId) {
    return { success: false, error: 'You can only cancel your own bookings.' };
  }

  if (booking.status === 'Completed') {
    return { success: false, error: 'Completed sessions cannot be cancelled.' };
  }

  if (booking.status === 'Cancelled') {
    return { success: false, error: 'This session has already been cancelled.' };
  }

  const offer = (state.offers || []).find((o) => o.id === booking.offerId);
  const slot = offer?.slots?.find((s) => s.id === booking.slotId);
  if (!offer || !slot) {
    return { success: false, error: 'Session slot details could not be located.' };
  }

  const refundInfo = calculateRefund(booking.creditCost, slot.startTime, now);
  const timestamp = new Date(now).toISOString();

  const updatedBookings = state.bookings.map((b) =>
    b.id === bookingId
      ? {
          ...b,
          status: 'Cancelled',
          cancelledAt: timestamp,
          refundAmount: refundInfo.refundAmount,
        }
      : b
  );

  const updatedOffers = state.offers.map((o) =>
    o.id === offer.id
      ? {
          ...o,
          slots: o.slots.map((s) => (s.id === slot.id ? { ...s, isBooked: false } : s)),
        }
      : o
  );

  const refundNote = refundInfo.isFullRefund
    ? `Full refund (>2h notice) for "${offer.title}"`
    : `50% rounded-down refund (<2h notice) for "${offer.title}"`;

  const ledgerEntry = createLedgerEntry({
    userId,
    bookingId,
    type: 'refund',
    amount: refundInfo.refundAmount,
    note: refundNote,
    date: timestamp,
  });

  return {
    success: true,
    booking: updatedBookings.find((b) => b.id === bookingId),
    refundInfo,
    ledgerEntry,
    bookings: updatedBookings,
    offers: updatedOffers,
    ledger: [ledgerEntry, ...(state.ledger || [])],
  };
}

/**
 * Marks a Booked session as Completed ONLY after its scheduled start time,
 * transferring credits to the mentor via an earning ledger entry.
 */
export function completeSession(state, { mentorId, bookingId, now = new Date() }) {
  const booking = (state.bookings || []).find((b) => b.id === bookingId);
  if (!booking) {
    return { success: false, error: 'Booking not found.' };
  }

  if (booking.mentorId !== mentorId) {
    return { success: false, error: 'Only the mentor of this offer can mark it completed.' };
  }

  if (booking.status === 'Cancelled') {
    return { success: false, error: 'Cancelled sessions cannot be marked as completed.' };
  }

  if (booking.status === 'Completed') {
    return { success: false, error: 'This session is already marked as completed.' };
  }

  const offer = (state.offers || []).find((o) => o.id === booking.offerId);
  const slot = offer?.slots?.find((s) => s.id === booking.slotId);
  if (!offer || !slot) {
    return { success: false, error: 'Related offer or slot not found.' };
  }

  const nowMs = new Date(now).getTime();
  const startMs = new Date(slot.startTime).getTime();
  if (nowMs < startMs) {
    return {
      success: false,
      error: 'Cannot mark session completed before its scheduled start time.',
    };
  }

  const timestamp = new Date(now).toISOString();
  const learner = (state.users || []).find((u) => u.id === booking.learnerId);

  const updatedBookings = state.bookings.map((b) =>
    b.id === bookingId
      ? {
          ...b,
          status: 'Completed',
          completedAt: timestamp,
        }
      : b
  );

  const ledgerEntry = createLedgerEntry({
    userId: mentorId,
    bookingId,
    type: 'earning',
    amount: booking.creditCost,
    note: `Earned for teaching "${offer.title}" to ${learner?.name || 'Learner'}`,
    date: timestamp,
  });

  return {
    success: true,
    booking: updatedBookings.find((b) => b.id === bookingId),
    ledgerEntry,
    bookings: updatedBookings,
    ledger: [ledgerEntry, ...(state.ledger || [])],
  };
}

/**
 * Computes mentor leaderboard stats for the bonus leaderboard widget.
 */
export function getMentorLeaderboard(users = [], bookings = [], offers = []) {
  return users
    .map((user) => {
      const mentorOffers = offers.filter((o) => o.mentorId === user.id);
      const completedCount = bookings.filter(
        (b) => b.mentorId === user.id && b.status === 'Completed'
      ).length;
      const creditsEarned = bookings
        .filter((b) => b.mentorId === user.id && b.status === 'Completed')
        .reduce((sum, b) => sum + b.creditCost, 0);

      const ratedOffers = mentorOffers.filter((o) => o.ratingCount > 0);
      const avgRating =
        ratedOffers.length > 0
          ? Number(
              (
                ratedOffers.reduce((sum, o) => sum + o.averageRating * o.ratingCount, 0) /
                ratedOffers.reduce((sum, o) => sum + o.ratingCount, 0)
              ).toFixed(2)
            )
          : 0;

      return {
        user,
        offerCount: mentorOffers.length,
        completedCount,
        creditsEarned,
        avgRating,
      };
    })
    .sort(
      (a, b) =>
        b.completedCount - a.completedCount ||
        b.avgRating - a.avgRating ||
        b.offerCount - a.offerCount
    );
}
