import { AlertCircle, CalendarClock, CheckCircle2, Clock, Coins, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useSkillSwap } from '../context/SkillSwapContext';
import {
  getBookingScheduleConflict,
  getContinuousBookingWarning,
  validateBooking,
} from '../services/bookingService';
import { isSlotInPast } from '../utils/validators';

function formatSlotTime(isoString) {
  const d = new Date(isoString);
  return d.toLocaleString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export default function BookingModal({ offer, onClose, onGoToSessions }) {
  const {
    users,
    offers,
    bookings,
    ledger,
    now,
    currentUser,
    currentBalance,
    bookSession,
  } = useSkillSwap();

  const [selectedSlotId, setSelectedSlotId] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [confirmedBooking, setConfirmedBooking] = useState(null);

  const liveOffer = useMemo(
    () => offers.find((o) => o.id === offer?.id) || offer,
    [offers, offer]
  );

  const sortedSlots = useMemo(() => {
    if (!liveOffer?.slots) return [];
    return [...liveOffer.slots].sort(
      (a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime()
    );
  }, [liveOffer]);

  const liveValidation = useMemo(() => {
    if (!selectedSlotId || !liveOffer) return null;
    return validateBooking({
      state: { users, offers, bookings, ledger },
      learnerId: currentUser.id,
      offerId: liveOffer.id,
      slotId: selectedSlotId,
      now,
    });
  }, [selectedSlotId, liveOffer, users, offers, bookings, ledger, currentUser, now]);

  const continuousBookingWarning = useMemo(() => {
    if (!selectedSlotId || !liveOffer) return '';
    return getContinuousBookingWarning({
      state: { offers, bookings },
      learnerId: currentUser.id,
      offerId: liveOffer.id,
      slotId: selectedSlotId,
    });
  }, [selectedSlotId, liveOffer, offers, bookings, currentUser.id]);

  if (!liveOffer) return null;

  const handleSelectSlot = (slotId) => {
    setSelectedSlotId(slotId);
    setErrorMsg('');
  };

  const handleConfirmBooking = () => {
    if (!selectedSlotId) {
      setErrorMsg('Please select a time slot first.');
      return;
    }

    const result = bookSession(liveOffer.id, selectedSlotId);
    if (!result.success) {
      setErrorMsg(result.error);
      return;
    }

    setErrorMsg('');
    setConfirmedBooking(result.booking);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
    >
      <div className="relative w-full max-w-lg overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-100 p-5 dark:border-slate-800">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-brand-600 dark:text-brand-400">
              {liveOffer.category} • {liveOffer.level}
            </span>
            <h2 className="mt-1 text-lg font-bold text-slate-900 dark:text-white">
              {liveOffer.title}
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Mentor: <span className="font-semibold text-slate-700 dark:text-slate-200">{liveOffer.mentorName}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        {confirmedBooking ? (
          <div className="space-y-4 p-6 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <div>
              <h3 className="text-xl font-bold text-slate-900 dark:text-white">
                Session Booked!
              </h3>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                Credits have been deducted from your wallet and recorded in the ledger.
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-left text-sm dark:border-slate-800 dark:bg-slate-800/60">
              <div className="flex justify-between py-1">
                <span className="text-slate-500 dark:text-slate-400">Booking ID</span>
                <span className="font-mono font-bold text-brand-600 dark:text-brand-400">
                  {confirmedBooking.id}
                </span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-slate-500 dark:text-slate-400">Credits Deducted</span>
                <span className="font-semibold text-rose-600 dark:text-rose-400">
                  -{confirmedBooking.creditCost} credits
                </span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-slate-500 dark:text-slate-400">New Wallet Balance</span>
                <span className="font-bold text-emerald-600 dark:text-emerald-400">
                  {currentBalance} credits
                </span>
              </div>
            </div>
            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                Back to Marketplace
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onGoToSessions();
                }}
                className="flex-1 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
              >
                View My Sessions
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4 p-5">
            {/* Session Summary Pill */}
            <div className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3 text-sm dark:bg-slate-800/70">
              <span className="flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-300">
                <Clock className="h-4 w-4 text-brand-500" />
                {liveOffer.duration} minutes
              </span>
              <span className="flex items-center gap-1.5 font-bold text-slate-900 dark:text-white">
                <Coins className="h-4 w-4 text-emerald-500" />
                {liveOffer.creditCost} credit{liveOffer.creditCost === 1 ? '' : 's'}
              </span>
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Your Balance: <strong className="text-slate-800 dark:text-slate-100">{currentBalance} cr</strong>
              </span>
            </div>

            {/* Own offer quick warning */}
            {liveOffer.mentorId === currentUser.id && (
              <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>You are the mentor for this offer. Members cannot book their own offer.</span>
              </div>
            )}

            {/* Slot Picker */}
            <div>
              <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                <CalendarClock className="h-4 w-4" />
                Select a Time Slot (Next 7 Days)
              </p>
              <div className="max-h-60 space-y-2 overflow-y-auto pr-1">
                {sortedSlots.map((slot) => {
                  const past = isSlotInPast(slot.startTime, now);
                  const taken = slot.isBooked;
                  const scheduleConflict = getBookingScheduleConflict({
                    state: { offers, bookings },
                    learnerId: currentUser.id,
                    offerId: liveOffer.id,
                    slotId: slot.id,
                  });
                  const unavailable = past || taken || Boolean(scheduleConflict);
                  const isSelected = selectedSlotId === slot.id;
                  const hoursAway =
                    (new Date(slot.startTime).getTime() - now.getTime()) / (1000 * 60 * 60);

                  return (
                    <button
                      key={slot.id}
                      type="button"
                      onClick={() => handleSelectSlot(slot.id)}
                      disabled={unavailable}
                      title={scheduleConflict || undefined}
                      className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-sm transition ${
                        isSelected
                          ? 'border-brand-600 bg-brand-50 ring-2 ring-brand-500/20 dark:border-brand-400 dark:bg-brand-950/50'
                          : unavailable
                          ? 'cursor-not-allowed border-slate-200 bg-slate-50 text-slate-400 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-500'
                          : 'border-slate-200 bg-white hover:border-brand-300 dark:border-slate-700 dark:bg-slate-900 dark:hover:border-brand-600'
                      }`}
                    >
                      <div>
                        <p className="font-semibold text-slate-800 dark:text-slate-100">
                          {formatSlotTime(slot.startTime)}
                        </p>
                        {scheduleConflict ? (
                          <p className="text-xs text-rose-600 dark:text-rose-400">Overlaps with an existing class</p>
                        ) : !past && !taken && (
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {hoursAway < 2
                              ? 'Starts in < 2 hrs (50% refund window)'
                              : 'Eligible for full refund if cancelled > 2 hrs ahead'}
                          </p>
                        )}
                      </div>
                      <div>
                        {past ? (
                          <span className="rounded-full bg-slate-200 px-2.5 py-0.5 text-xs font-semibold text-slate-600 dark:bg-slate-700 dark:text-slate-300">
                            Past
                          </span>
                        ) : taken ? (
                          <span className="rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-semibold text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
                            Taken
                          </span>
                        ) : scheduleConflict ? (
                          <span className="rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-semibold text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
                            Overlap
                          </span>
                        ) : (
                          <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                            Available
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Live Validation / Submission Error Alert */}
            {(errorMsg || (liveValidation && !liveValidation.valid)) && (
              <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-300">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{errorMsg || liveValidation?.error}</span>
              </div>
            )}

            {continuousBookingWarning && (
              <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{continuousBookingWarning}</span>
              </div>
            )}

            {/* Footer Buttons */}
            <div className="flex gap-3 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmBooking}
                className="flex-1 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700 disabled:opacity-50"
              >
                Confirm Booking ({liveOffer.creditCost} cr)
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
