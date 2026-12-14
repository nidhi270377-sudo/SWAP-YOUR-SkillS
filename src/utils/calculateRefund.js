const TWO_HOURS_MS = 2 * 60 * 60 * 1000;

/**
 * Calculates cancellation refund using the 2-hour rule:
 * - >= 2 hours before session start: full refund
 * - < 2 hours before session start: 50% refund rounded down
 */
export function calculateRefund(creditCost, slotStartTime, now = new Date()) {
  const startMs = new Date(slotStartTime).getTime();
  const nowMs = new Date(now).getTime();
  const diffMs = startMs - nowMs;
  const hoursRemaining = diffMs / (1000 * 60 * 60);

  if (diffMs >= TWO_HOURS_MS) {
    return {
      refundAmount: creditCost,
      isFullRefund: true,
      hoursRemaining,
    };
  }

  return {
    refundAmount: Math.floor(creditCost * 0.5),
    isFullRefund: false,
    hoursRemaining,
  };
}
