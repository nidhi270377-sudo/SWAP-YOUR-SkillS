import { describe, expect, it } from 'vitest';
import { createSeedData } from '../src/data/seedData';
import { evaluateUserAchievements } from '../src/services/achievementService';
import {
  buildSessionsCsv,
  getDashboardStats,
  getGlobalAnalytics,
  getPersonalizedRecommendations,
  getUserCalendarSessions,
} from '../src/services/analyticsService';
import {
  bookSession,
  cancelSession,
  completeSession,
  validateBooking,
} from '../src/services/bookingService';
import { addSlotToOffer, createOffer, filterAndSortOffers, getOpenSlotsCount } from '../src/services/offerService';
import { submitRating } from '../src/services/ratingService';
import { getUserBalance, getWalletSummary } from '../src/services/walletService';

describe('SwapYour Skill Core Business Logic', () => {
  it('initializes 4 demo users with 10 credits each and at least 12 offers', () => {
    const baseNow = new Date('2026-12-14T10:00:00.000Z');
    const state = createSeedData(baseNow);

    expect(state.users).toHaveLength(4);
    expect(state.offers.length).toBeGreaterThanOrEqual(12);

    state.users.forEach((user) => {
      expect(getUserBalance(user, state.ledger)).toBe(10);
    });

    // Offer 6 is seeded as Fully Booked
    const offer6 = state.offers.find((o) => o.id === 'offer-6');
    expect(getOpenSlotsCount(offer6, baseNow)).toBe(0);
  });

  it('filters and sorts marketplace offers accurately', () => {
    const baseNow = new Date('2026-12-14T10:00:00.000Z');
    const state = createSeedData(baseNow);

    const searchByMentor = filterAndSortOffers(state.offers, { search: 'Bob Smith' });
    expect(searchByMentor.every((o) => o.mentorName === 'Bob Smith')).toBe(true);

    const filtered = filterAndSortOffers(state.offers, {
      category: 'Programming',
      level: 'Beginner',
      sortBy: 'cost-asc',
    });
    expect(filtered.length).toBeGreaterThan(0);
    expect(filtered.every((o) => o.category === 'Programming' && o.level === 'Beginner')).toBe(true);
    for (let i = 1; i < filtered.length; i += 1) {
      expect(filtered[i].creditCost).toBeGreaterThanOrEqual(filtered[i - 1].creditCost);
    }
  });

  it('books a 3-credit session with 10 credits, deducts balance to 7, and records ledger', () => {
    const baseNow = new Date('2026-12-14T10:00:00.000Z');
    const state = createSeedData(baseNow);
    const bob = state.users.find((u) => u.id === 'user-bob');

    // offer-1 is Alice's 3-credit offer
    const result = bookSession(state, {
      learnerId: bob.id,
      offerId: 'offer-1',
      slotId: 'slot-1-2',
      now: baseNow,
    });

    expect(result.success).toBe(true);
    expect(result.booking.id).toMatch(/^BK-/);
    expect(getUserBalance(bob, result.ledger)).toBe(7);
    expect(result.ledger).toHaveLength(1);
    expect(result.ledger[0].type).toBe('booking');
    expect(result.ledger[0].amount).toBe(-3);

    const updatedOffer = result.offers.find((o) => o.id === 'offer-1');
    const bookedSlot = updatedOffer.slots.find((s) => s.id === 'slot-1-2');
    expect(bookedSlot.isBooked).toBe(true);
  });

  it('enforces all 6 booking blocks', () => {
    const baseNow = new Date('2026-12-14T10:00:00.000Z');
    let state = createSeedData(baseNow);

    // 6. Own offer block
    const ownCheck = validateBooking({
      state,
      learnerId: 'user-alice',
      offerId: 'offer-1',
      slotId: 'slot-1-2',
      now: baseNow,
    });
    expect(ownCheck.valid).toBe(false);
    expect(ownCheck.error).toMatch(/own/i);

    // 3. Past slot block
    const pastCheck = validateBooking({
      state,
      learnerId: 'user-bob',
      offerId: 'offer-3',
      slotId: 'slot-3-past',
      now: baseNow,
    });
    expect(pastCheck.valid).toBe(false);
    expect(pastCheck.error).toMatch(/past/i);

    // 2. Already booked slot block
    const takenCheck = validateBooking({
      state,
      learnerId: 'user-bob',
      offerId: 'offer-13',
      slotId: 'slot-13-2',
      now: baseNow,
    });
    expect(takenCheck.valid).toBe(false);
    expect(takenCheck.error).toMatch(/already booked/i);

    // 5. Overlapping booking block: offer-1 slot-1-1 (+75m) & offer-7 slot-7-1 (+75m)
    const b1 = bookSession(state, {
      learnerId: 'user-bob',
      offerId: 'offer-1',
      slotId: 'slot-1-1',
      now: baseNow,
    });
    expect(b1.success).toBe(true);
    state = { ...state, ...b1 };

    const overlapCheck = bookSession(state, {
      learnerId: 'user-bob',
      offerId: 'offer-7',
      slotId: 'slot-7-1',
      now: baseNow,
    });
    expect(overlapCheck.success).toBe(false);
    expect(overlapCheck.error).toMatch(/overlap/i);

    // 1. Insufficient credits: Bob spent 3 (has 7). Book 4-cr offer-10 (has 3 left). Then try 5-cr offer-2.
    const b2 = bookSession(state, {
      learnerId: 'user-bob',
      offerId: 'offer-10',
      slotId: 'slot-10-1',
      now: baseNow,
    });
    expect(b2.success).toBe(true);
    state = { ...state, ...b2 };
    expect(getUserBalance(state.users.find((u) => u.id === 'user-bob'), state.ledger)).toBe(3);

    const lowCreditCheck = bookSession(state, {
      learnerId: 'user-bob',
      offerId: 'offer-2',
      slotId: 'slot-2-2',
      now: baseNow,
    });
    expect(lowCreditCheck.success).toBe(false);
    expect(lowCreditCheck.error).toMatch(/not enough credits/i);

    // 4. Max 3 active bookings limit: Bob books a 1-credit offer-11 (now 3 active bookings), then tries a 4th (1-credit offer-14)
    const b3 = bookSession(state, {
      learnerId: 'user-bob',
      offerId: 'offer-11',
      slotId: 'slot-11-2',
      now: baseNow,
    });
    expect(b3.success).toBe(true);
    state = { ...state, ...b3 };

    const limitCheck = bookSession(state, {
      learnerId: 'user-bob',
      offerId: 'offer-14',
      slotId: 'slot-14-1',
      now: baseNow,
    });
    expect(limitCheck.success).toBe(false);
    expect(limitCheck.error).toMatch(/limit reached/i);
  });

  it('applies the 2-hour cancellation refund rule (full >2h, 50% rounded down <2h) and reopens slot', () => {
    const baseNow = new Date('2026-12-14T10:00:00.000Z');
    let state = createSeedData(baseNow);
    const bob = state.users.find((u) => u.id === 'user-bob');

    // Book 3-credit slot 5 hours away (slot-1-2)
    const booked5h = bookSession(state, {
      learnerId: bob.id,
      offerId: 'offer-1',
      slotId: 'slot-1-2',
      now: baseNow,
    });
    state = { ...state, ...booked5h };
    expect(getUserBalance(bob, state.ledger)).toBe(7);

    // Cancel 5 hours before -> full 3-credit refund
    const cancelled5h = cancelSession(state, {
      userId: bob.id,
      bookingId: booked5h.booking.id,
      now: baseNow,
    });
    expect(cancelled5h.success).toBe(true);
    expect(cancelled5h.refundInfo.refundAmount).toBe(3);
    state = { ...state, ...cancelled5h };
    expect(getUserBalance(bob, state.ledger)).toBe(10);

    // Slot reopened
    const reopenedSlot = state.offers
      .find((o) => o.id === 'offer-1')
      .slots.find((s) => s.id === 'slot-1-2');
    expect(reopenedSlot.isBooked).toBe(false);

    // Book 3-credit slot 75 minutes away (slot-1-1) -> cancel < 2h -> floor(3 * 0.5) = 1 credit refund
    const booked75m = bookSession(state, {
      learnerId: bob.id,
      offerId: 'offer-1',
      slotId: 'slot-1-1',
      now: baseNow,
    });
    state = { ...state, ...booked75m };
    const cancelled75m = cancelSession(state, {
      userId: bob.id,
      bookingId: booked75m.booking.id,
      now: baseNow,
    });
    expect(cancelled75m.success).toBe(true);
    expect(cancelled75m.refundInfo.refundAmount).toBe(1);
    state = { ...state, ...cancelled75m };
    expect(getUserBalance(bob, state.ledger)).toBe(8);
  });

  it('enforces mentor completion timing, earning payout, single rating, and wallet reconciliation', () => {
    const baseNow = new Date('2026-12-14T10:00:00.000Z');
    let state = createSeedData(baseNow);
    const alice = state.users.find((u) => u.id === 'user-alice');
    const bob = state.users.find((u) => u.id === 'user-bob');

    const booked = bookSession(state, {
      learnerId: bob.id,
      offerId: 'offer-1',
      slotId: 'slot-1-1', // +75 mins
      now: baseNow,
    });
    state = { ...state, ...booked };

    // Mentor tries to complete BEFORE start time -> blocked
    const earlyComplete = completeSession(state, {
      mentorId: alice.id,
      bookingId: booked.booking.id,
      now: baseNow,
    });
    expect(earlyComplete.success).toBe(false);
    expect(earlyComplete.error).toMatch(/before/i);

    // Mentor completes AFTER start time -> succeeds and adds +3 credits to Alice
    const afterStart = new Date(baseNow.getTime() + 90 * 60 * 1000);
    const completed = completeSession(state, {
      mentorId: alice.id,
      bookingId: booked.booking.id,
      now: afterStart,
    });
    expect(completed.success).toBe(true);
    state = { ...state, ...completed };
    expect(getUserBalance(alice, state.ledger)).toBe(13);

    // Cancelling a completed session is blocked
    const cancelCompleted = cancelSession(state, {
      userId: bob.id,
      bookingId: booked.booking.id,
      now: afterStart,
    });
    expect(cancelCompleted.success).toBe(false);

    // Rate completed session once -> updates averageRating
    const rated = submitRating(state, {
      userId: bob.id,
      bookingId: booked.booking.id,
      score: 5,
      now: afterStart,
    });
    expect(rated.success).toBe(true);
    state = { ...state, ...rated };

    const offer1 = state.offers.find((o) => o.id === 'offer-1');
    expect(offer1.ratingCount).toBe(9);

    // Second rating is blocked
    const secondRate = submitRating(state, {
      userId: bob.id,
      bookingId: booked.booking.id,
      score: 1,
      now: afterStart,
    });
    expect(secondRate.success).toBe(false);

    // Wallet reconciliation holds for all users
    state.users.forEach((user) => {
      expect(getWalletSummary(user, state.ledger).reconciles).toBe(true);
    });
  });

  it('validates offer creation in Mentor Desk', () => {
    const baseNow = new Date('2026-12-14T10:00:00.000Z');
    const state = createSeedData(baseNow);
    const alice = state.users[0];

    const invalidNoSlots = createOffer(
      state.offers,
      alice,
      {
        title: 'Docker Basics',
        category: 'Programming',
        level: 'Beginner',
        duration: 30,
        creditCost: 2,
        slots: [],
      },
      baseNow
    );
    expect(invalidNoSlots.success).toBe(false);

    const validOffer = createOffer(
      state.offers,
      alice,
      {
        title: 'Docker Basics',
        category: 'Programming',
        level: 'Beginner',
        duration: 30,
        creditCost: 2,
        slots: [{ startTime: new Date(baseNow.getTime() + 4 * 60 * 60 * 1000).toISOString() }],
      },
      baseNow
    );
    expect(validOffer.success).toBe(true);
    expect(validOffer.offers).toHaveLength(state.offers.length + 1);
  });

  it('dynamically adds a new non-overlapping future slot to an existing mentor offer', () => {
    const baseNow = new Date('2026-12-14T10:00:00.000Z');
    const state = createSeedData(baseNow);
    const alice = state.users.find((u) => u.id === 'user-alice');

    // Past slot rejected
    const pastResult = addSlotToOffer(
      state.offers,
      alice.id,
      'offer-1',
      new Date(baseNow.getTime() - 60 * 60 * 1000).toISOString(),
      baseNow
    );
    expect(pastResult.success).toBe(false);

    // Valid future slot within 7 days succeeds
    const futureResult = addSlotToOffer(
      state.offers,
      alice.id,
      'offer-1',
      new Date(baseNow.getTime() + 48 * 60 * 60 * 1000).toISOString(),
      baseNow
    );
    expect(futureResult.success).toBe(true);
    const updatedOffer1 = futureResult.offers.find((o) => o.id === 'offer-1');
    expect(updatedOffer1.slots).toHaveLength(5);
  });

  it('computes dashboard stats, analytics, personalized recommendations, calendar, CSV, and achievements', () => {
    const baseNow = new Date('2026-12-14T10:00:00.000Z');
    let state = createSeedData(baseNow);
    const alice = state.users.find((u) => u.id === 'user-alice');
    const bob = state.users.find((u) => u.id === 'user-bob');

    // Bob books Alice's Programming offer-1 (3 credits)
    const b1 = bookSession(state, {
      learnerId: bob.id,
      offerId: 'offer-1',
      slotId: 'slot-1-1', // +75m (same day)
      now: baseNow,
    });
    expect(b1.success).toBe(true);
    state = { ...state, ...b1 };

    // Bob's recommendations prioritize Programming offers
    const recs = getPersonalizedRecommendations(state.offers, state.bookings, bob.id, baseNow);
    expect(recs.length).toBeGreaterThan(0);
    expect(recs[0].offer.category).toBe('Programming');

    // Calendar shows Bob's today session
    const bobCal = getUserCalendarSessions(state.bookings, state.offers, state.users, bob.id, baseNow);
    expect(bobCal).toHaveLength(1);
    expect(bobCal[0].isToday).toBe(true);
    expect(bobCal[0].role).toBe('Learning');

    // Complete session after start time
    const afterStart = new Date(baseNow.getTime() + 90 * 60 * 1000);
    const comp = completeSession(state, {
      mentorId: alice.id,
      bookingId: b1.booking.id,
      now: afterStart,
    });
    expect(comp.success).toBe(true);
    state = { ...state, ...comp };

    // Dashboard stats for Alice (earned 3 cr, 1 completed) and Bob (spent 3 cr, 1 completed)
    const aliceStats = getDashboardStats(alice, state);
    expect(aliceStats.creditsEarned).toBe(3);
    expect(aliceStats.completedSessions).toBe(1);

    const bobStats = getDashboardStats(bob, state);
    expect(bobStats.creditsSpent).toBe(3);
    expect(bobStats.completedSessions).toBe(1);

    // Global analytics
    const globalAnalytics = getGlobalAnalytics(state);
    expect(globalAnalytics.totalCompletedSessions).toBe(1);
    expect(globalAnalytics.totalCreditsExchanged).toBe(3);
    expect(globalAnalytics.creditsByMemberData).toHaveLength(4);

    // Session history CSV
    const csv = buildSessionsCsv(bob, state.bookings, state.offers, state.users);
    expect(csv).toContain(b1.booking.id);
    expect(csv).toContain('Completed');

    // Achievements: Bob unlocked First Booking, Alice unlocked First Teaching Session + Top Rated Mentor
    const bobAch = evaluateUserAchievements(bob.id, state, {}, afterStart);
    expect(bobAch.evaluated.find((a) => a.id === 'first_booking').unlocked).toBe(true);

    const aliceAch = evaluateUserAchievements(alice.id, state, {}, afterStart);
    expect(aliceAch.evaluated.find((a) => a.id === 'first_teaching').unlocked).toBe(true);
    expect(aliceAch.evaluated.find((a) => a.id === 'top_rated_mentor').unlocked).toBe(true);
  });
});
