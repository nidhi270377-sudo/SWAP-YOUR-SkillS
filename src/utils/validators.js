export const ALLOWED_LEVELS = ['Beginner', 'Intermediate', 'Advanced'];
export const ALLOWED_DURATIONS = [30, 60];
export const ALLOWED_CATEGORIES = [
  'Programming',
  'Design',
  'Languages',
  'Music',
  'Academics',
  'Productivity',
];

/**
 * Checks whether two time intervals [startA, endA) and [startB, endB) overlap.
 */
export function doTimeSlotsOverlap(startA, durationAMin, startB, durationBMin) {
  const aStart = new Date(startA).getTime();
  const aEnd = aStart + Number(durationAMin) * 60 * 1000;
  const bStart = new Date(startB).getTime();
  const bEnd = bStart + Number(durationBMin) * 60 * 1000;

  return aStart < bEnd && bStart < aEnd;
}

/**
 * Checks if a slot's start time is in the past (<= current time).
 */
export function isSlotInPast(slotStartTime, now = new Date()) {
  return new Date(slotStartTime).getTime() <= new Date(now).getTime();
}

/**
 * Validates new offer creation inputs from Mentor Desk.
 */
export function validateOfferInput(input, now = new Date()) {
  const errors = [];
  const title = (input.title || '').trim();
  const category = (input.category || '').trim();
  const level = (input.level || '').trim();
  const duration = Number(input.duration);
  const creditCost = Number(input.creditCost);
  const slots = Array.isArray(input.slots) ? input.slots : [];

  if (!title) {
    errors.push('Offer title is required.');
  } else if (title.length < 3) {
    errors.push('Offer title must be at least 3 characters.');
  }

  if (!category) {
    errors.push('Category is required.');
  }

  if (!ALLOWED_LEVELS.includes(level)) {
    errors.push('Level must be Beginner, Intermediate, or Advanced.');
  }

  if (!ALLOWED_DURATIONS.includes(duration)) {
    errors.push('Duration must be 30 or 60 minutes.');
  }

  if (!Number.isInteger(creditCost) || creditCost < 1 || creditCost > 5) {
    errors.push('Credit cost must be a whole number between 1 and 5.');
  }

  const validSlots = slots.filter((s) => s && s.startTime);
  if (validSlots.length === 0) {
    errors.push('At least one valid time slot is required.');
  } else {
    const nowMs = new Date(now).getTime();
    const sevenDaysMs = nowMs + 7 * 24 * 60 * 60 * 1000;
    for (let i = 0; i < validSlots.length; i += 1) {
      const slotMs = new Date(validSlots[i].startTime).getTime();
      if (Number.isNaN(slotMs)) {
        errors.push(`Slot #${i + 1} has an invalid date/time.`);
      } else if (slotMs <= nowMs) {
        errors.push(`Slot #${i + 1} must be in the future.`);
      } else if (slotMs > sevenDaysMs) {
        errors.push(`Slot #${i + 1} must be within the next 7 days.`);
      }

      for (let j = i + 1; j < validSlots.length; j += 1) {
        if (
          !Number.isNaN(slotMs) &&
          !Number.isNaN(new Date(validSlots[j].startTime).getTime()) &&
          doTimeSlotsOverlap(
            validSlots[i].startTime,
            duration || 30,
            validSlots[j].startTime,
            duration || 30
          )
        ) {
          errors.push(`Slot #${i + 1} and Slot #${j + 1} overlap with each other.`);
        }
      }
    }
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}
