import { generateId } from '../utils/generateBookingId';
import { doTimeSlotsOverlap, isSlotInPast, validateOfferInput } from '../utils/validators';

/**
 * Counts remaining unbooked future slots on an offer.
 */
export function getOpenSlotsCount(offer, now = new Date()) {
  if (!offer || !Array.isArray(offer.slots)) return 0;
  return offer.slots.filter((slot) => !slot.isBooked && !isSlotInPast(slot.startTime, now)).length;
}

/**
 * Filters and sorts marketplace offers by search query, category, level, and sort option.
 */
export function filterAndSortOffers(
  offers = [],
  { search = '', category = 'All', level = 'All', sortBy = 'rating-desc' } = {}
) {
  const query = search.trim().toLowerCase();

  const filtered = offers.filter((offer) => {
    const matchesSearch =
      !query ||
      offer.title.toLowerCase().includes(query) ||
      offer.mentorName.toLowerCase().includes(query) ||
      (offer.description && offer.description.toLowerCase().includes(query));

    const matchesCategory = category === 'All' || offer.category === category;
    const matchesLevel = level === 'All' || offer.level === level;

    return matchesSearch && matchesCategory && matchesLevel;
  });

  const sorted = [...filtered];
  sorted.sort((a, b) => {
    switch (sortBy) {
      case 'rating-asc':
        return a.averageRating - b.averageRating || b.creditCost - a.creditCost;
      case 'cost-asc':
        return a.creditCost - b.creditCost || b.averageRating - a.averageRating;
      case 'cost-desc':
        return b.creditCost - a.creditCost || b.averageRating - a.averageRating;
      case 'rating-desc':
      default:
        return b.averageRating - a.averageRating || b.ratingCount - a.ratingCount;
    }
  });

  return sorted;
}

/**
 * Creates a new skill offer from Mentor Desk after validating inputs.
 */
export function createOffer(offers = [], mentor, offerInput, now = new Date()) {
  if (!mentor) {
    return { success: false, error: 'Active mentor profile not found.' };
  }

  const validation = validateOfferInput(offerInput, now);
  if (!validation.valid) {
    return { success: false, error: validation.errors[0], errors: validation.errors };
  }

  const mentorOffers = offers.filter((offer) => offer.mentorId === mentor.id);
  const scheduleConflict = offerInput.slots
    .filter((slot) => slot && slot.startTime)
    .some((slot) =>
      mentorOffers.some((existingOffer) =>
        (existingOffer.slots || []).some((existingSlot) =>
          !isSlotInPast(existingSlot.startTime, now) &&
          doTimeSlotsOverlap(
            slot.startTime,
            Number(offerInput.duration),
            existingSlot.startTime,
            Number(existingOffer.duration)
          )
        )
      )
    );
  if (scheduleConflict) {
    return {
      success: false,
      error: 'One or more time slots overlap with another offer on your schedule. A mentor can only teach one session at a time.',
      errors: ['One or more time slots overlap with another offer on your schedule. A mentor can only teach one session at a time.'],
    };
  }

  const normalizedSlots = offerInput.slots
    .filter((s) => s && s.startTime)
    .map((slot) => ({
      id: generateId('SLOT'),
      startTime: new Date(slot.startTime).toISOString(),
      isBooked: false,
    }))
    .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());

  const newOffer = {
    id: generateId('OFR'),
    title: offerInput.title.trim(),
    description: (offerInput.description || '').trim() || `Peer mentoring session with ${mentor.name}.`,
    mentorId: mentor.id,
    mentorName: mentor.name,
    category: offerInput.category.trim(),
    level: offerInput.level.trim(),
    duration: Number(offerInput.duration),
    creditCost: Number(offerInput.creditCost),
    averageRating: 0,
    ratingCount: 0,
    slots: normalizedSlots,
  };

  return {
    success: true,
    offer: newOffer,
    offers: [newOffer, ...offers],
  };
}

/**
 * Dynamically adds a new future time slot to a mentor's existing offer.
 */
export function addSlotToOffer(offers = [], mentorId, offerId, startTime, now = new Date()) {
  const offer = offers.find((o) => o.id === offerId);
  if (!offer) {
    return { success: false, error: 'Offer not found.' };
  }

  if (offer.mentorId !== mentorId) {
    return { success: false, error: 'Only the offer mentor can add new time slots.' };
  }

  const slotDate = new Date(startTime);
  if (!startTime || Number.isNaN(slotDate.getTime())) {
    return { success: false, error: 'Please select a valid date and time.' };
  }

  const nowMs = new Date(now).getTime();
  const sevenDaysMs = nowMs + 7 * 24 * 60 * 60 * 1000;
  if (slotDate.getTime() <= nowMs) {
    return { success: false, error: 'New time slot must be in the future.' };
  }
  if (slotDate.getTime() > sevenDaysMs) {
    return { success: false, error: 'New time slot must be within the next 7 days.' };
  }

  const overlaps = offers
    .filter((existingOffer) => existingOffer.mentorId === mentorId)
    .some((existingOffer) =>
      (existingOffer.slots || []).some((existing) =>
        !isSlotInPast(existing.startTime, now) &&
        doTimeSlotsOverlap(
          existing.startTime,
          existingOffer.duration,
          slotDate.toISOString(),
          offer.duration
        )
      )
    );
  if (overlaps) {
    return {
      success: false,
      error: 'This time slot overlaps with another session on your schedule. A mentor can only teach one session at a time.',
    };
  }

  const newSlot = {
    id: generateId('SLOT'),
    startTime: slotDate.toISOString(),
    isBooked: false,
  };

  const updatedOffers = offers.map((o) =>
    o.id === offerId
      ? {
          ...o,
          slots: [...(o.slots || []), newSlot].sort(
            (a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime()
          ),
        }
      : o
  );

  return {
    success: true,
    slot: newSlot,
    offers: updatedOffers,
  };
}
