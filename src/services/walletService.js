import { generateId } from '../utils/generateBookingId';

const VALID_TYPES = ['booking', 'refund', 'earning'];

/**
 * Computes a user's live wallet balance strictly from startingCredits + sum(ledger).
 */
export function getUserBalance(user, ledger = []) {
  if (!user) return 0;
  const startingCredits = Number(user.startingCredits ?? 10);
  const ledgerSum = ledger
    .filter((entry) => entry.userId === user.id)
    .reduce((sum, entry) => sum + Number(entry.amount), 0);
  return startingCredits + ledgerSum;
}

/**
 * Returns a user's ledger entries sorted newest first.
 */
export function getUserLedger(ledger = [], userId) {
  return ledger
    .filter((entry) => entry.userId === userId)
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
}

/**
 * Computes wallet summary totals for display and reconciliation checks.
 */
export function getWalletSummary(user, ledger = []) {
  const entries = getUserLedger(ledger, user?.id);
  const totalSpent = entries
    .filter((e) => e.type === 'booking')
    .reduce((sum, e) => sum + Math.abs(e.amount), 0);
  const totalRefunded = entries
    .filter((e) => e.type === 'refund')
    .reduce((sum, e) => sum + e.amount, 0);
  const totalEarned = entries
    .filter((e) => e.type === 'earning')
    .reduce((sum, e) => sum + e.amount, 0);
  const ledgerNet = entries.reduce((sum, e) => sum + e.amount, 0);
  const startingCredits = Number(user?.startingCredits ?? 10);
  const balance = startingCredits + ledgerNet;

  return {
    startingCredits,
    totalSpent,
    totalRefunded,
    totalEarned,
    ledgerNet,
    balance,
    reconciles: balance === startingCredits + ledgerNet,
  };
}

/**
 * Creates a validated ledger entry.
 */
export function createLedgerEntry({
  userId,
  bookingId,
  type,
  amount,
  note = '',
  date = new Date().toISOString(),
}) {
  if (!VALID_TYPES.includes(type)) {
    throw new Error(`Invalid ledger transaction type: ${type}`);
  }
  return {
    id: generateId('TXN'),
    date,
    userId,
    bookingId,
    type,
    amount: Number(amount),
    note,
  };
}

/**
 * Generates CSV content for a user's transaction ledger.
 */
export function buildLedgerCsv(user, entries = [], bookings = [], offers = []) {
  const header = ['Transaction ID', 'Date', 'User', 'Booking ID', 'Skill', 'Type', 'Amount', 'Note'];
  const rows = entries.map((entry) => {
    const booking = bookings.find((b) => b.id === entry.bookingId);
    const offer = booking ? offers.find((o) => o.id === booking.offerId) : null;
    const cols = [
      entry.id,
      new Date(entry.date).toISOString(),
      user?.name || entry.userId,
      entry.bookingId || '',
      offer?.title || '',
      entry.type,
      entry.amount > 0 ? `+${entry.amount}` : String(entry.amount),
      entry.note || '',
    ];
    return cols.map((col) => `"${String(col).replace(/"/g, '""')}"`).join(',');
  });

  return [header.join(','), ...rows].join('\n');
}
