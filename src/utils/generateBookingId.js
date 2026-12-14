/**
 * Generates unique identifiers for bookings, offers, slots, ledger entries, and ratings.
 */
function randomSuffix(length = 4) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let result = '';
  for (let i = 0; i < length; i += 1) {
    result += chars[Math.floor(Math.random() * chars.length)];
  }
  return result;
}

export function generateBookingId(existingBookings = []) {
  const existingIds = new Set(existingBookings.map((b) => b.id));
  let candidate = '';
  do {
    const timePart = Date.now().toString(36).toUpperCase().slice(-4);
    candidate = `BK-${timePart}${randomSuffix(3)}`;
  } while (existingIds.has(candidate));
  return candidate;
}

export function generateId(prefix = 'ID') {
  const timePart = Date.now().toString(36).toUpperCase().slice(-5);
  return `${prefix}-${timePart}-${randomSuffix(4)}`;
}
