import { Calendar, Coins, Info, Star, User, XCircle } from 'lucide-react';
import { useState } from 'react';
import { calculateRefund } from '../utils/calculateRefund';

const STATUS_BADGE = {
  Booked:
    'bg-brand-50 text-brand-700 border-brand-200 dark:bg-brand-950/50 dark:text-brand-300 dark:border-brand-800/70',
  Completed:
    'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/70',
  Cancelled:
    'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700',
};

export default function SessionCard({
  booking,
  offer,
  slot,
  mentorName,
  existingRating,
  now = new Date(),
  onCancel,
  onRate,
}) {
  const [hoverStar, setHoverStar] = useState(0);
  const [selectedStar, setSelectedStar] = useState(0);

  const refundPreview =
    booking.status === 'Booked' && slot
      ? calculateRefund(booking.creditCost, slot.startTime, now)
      : null;

  const formattedTime = slot
    ? new Date(slot.startTime).toLocaleString(undefined, {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      })
    : 'Scheduled time unavailable';

  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-xs font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
              {booking.id}
            </span>
            <span
              className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                STATUS_BADGE[booking.status] || ''
              }`}
            >
              {booking.status}
            </span>
          </div>

          <h3 className="mt-2 text-lg font-bold text-slate-900 dark:text-white">
            {offer?.title || 'Skill Session'}
          </h3>

          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-600 dark:text-slate-400">
            <span className="flex items-center gap-1.5">
              <User className="h-4 w-4 text-slate-400" />
              Mentor: <strong className="text-slate-800 dark:text-slate-200">{mentorName}</strong>
            </span>
            <span className="flex items-center gap-1.5">
              <Calendar className="h-4 w-4 text-brand-500" />
              {formattedTime}
            </span>
            <span className="flex items-center gap-1.5">
              <Coins className="h-4 w-4 text-emerald-500" />
              {booking.creditCost} credit{booking.creditCost === 1 ? '' : 's'}
            </span>
          </div>
        </div>

        {/* Action area */}
        <div className="flex flex-col items-end gap-2">
          {booking.status === 'Booked' && (
            <button
              type="button"
              onClick={() => onCancel(booking.id)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-bold text-rose-700 transition hover:bg-rose-100 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-300 dark:hover:bg-rose-900/50"
            >
              <XCircle className="h-4 w-4" />
              Cancel Booking
            </button>
          )}
        </div>
      </div>

      {/* Refund policy preview while Booked */}
      {booking.status === 'Booked' && refundPreview && (
        <div className="mt-4 flex items-center gap-2 rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600 dark:bg-slate-800/70 dark:text-slate-300">
          <Info className="h-4 w-4 shrink-0 text-brand-500" />
          <span>
            {refundPreview.isFullRefund ? (
              <>
                More than 2 hours before start: cancelling now grants a{' '}
                <strong className="text-emerald-600 dark:text-emerald-400">
                  full refund ({refundPreview.refundAmount} cr)
                </strong>
                .
              </>
            ) : (
              <>
                Less than 2 hours before start: cancelling now grants a{' '}
                <strong className="text-amber-600 dark:text-amber-400">
                  50% rounded-down refund ({refundPreview.refundAmount} cr)
                </strong>
                .
              </>
            )}
          </span>
        </div>
      )}

      {/* Cancellation summary */}
      {booking.status === 'Cancelled' && (
        <div className="mt-4 rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600 dark:bg-slate-800/60 dark:text-slate-400">
          Cancelled • Refunded{' '}
          <strong className="text-slate-800 dark:text-slate-200">
            {booking.refundAmount ?? 0} credit{(booking.refundAmount ?? 0) === 1 ? '' : 's'}
          </strong>{' '}
          and reopened slot.
        </div>
      )}

      {/* Rating Widget for Completed Sessions */}
      {booking.status === 'Completed' && (
        <div className="mt-4 border-t border-slate-100 pt-3.5 dark:border-slate-800">
          {existingRating ? (
            <div className="flex items-center justify-between text-sm">
              <span className="font-medium text-slate-600 dark:text-slate-300">
                Your rating submitted:
              </span>
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    className={`h-4 w-4 ${
                      star <= existingRating.score
                        ? 'fill-amber-400 text-amber-400'
                        : 'text-slate-300 dark:text-slate-700'
                    }`}
                  />
                ))}
                <span className="ml-1.5 text-xs font-bold text-slate-700 dark:text-slate-200">
                  {existingRating.score}/5
                </span>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                Rate this completed session:
              </span>
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((star) => {
                    const active = star <= (hoverStar || selectedStar);
                    return (
                      <button
                        key={star}
                        type="button"
                        onMouseEnter={() => setHoverStar(star)}
                        onMouseLeave={() => setHoverStar(0)}
                        onClick={() => setSelectedStar(star)}
                        aria-label={`Rate ${star} stars`}
                        className="p-0.5 transition hover:scale-110"
                      >
                        <Star
                          className={`h-5 w-5 ${
                            active
                              ? 'fill-amber-400 text-amber-400'
                              : 'text-slate-300 dark:text-slate-600'
                          }`}
                        />
                      </button>
                    );
                  })}
                </div>
                <button
                  type="button"
                  disabled={selectedStar === 0}
                  onClick={() => onRate(booking.id, selectedStar)}
                  className="rounded-lg bg-brand-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Submit Rating
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </article>
  );
}
