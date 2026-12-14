import { Calendar, Clock, Coins, Star, UserCheck } from 'lucide-react';
import { useSkillSwap } from '../context/SkillSwapContext';
import { getOpenSlotsCount } from '../services/offerService';

const LEVEL_STYLES = {
  Beginner:
    'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/70',
  Intermediate:
    'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/70',
  Advanced:
    'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800/70',
};

export default function OfferCard({ offer, currentUserId, onSelectOffer }) {
  const { now, compactMode } = useSkillSwap();
  const openSlots = getOpenSlotsCount(offer, now);
  const isFullyBooked = openSlots === 0;
  const isOwnOffer = offer.mentorId === currentUserId;

  return (
    <article
      className={`flex h-full flex-col justify-between rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 ${
        compactMode ? 'p-3.5' : 'p-5'
      }`}
    >
      <div>
        {/* Top Metadata Row */}
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
          <span className="rounded-md bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-700 dark:bg-brand-950/60 dark:text-brand-300">
            {offer.category}
          </span>
          <span
            className={`rounded-md border px-2.5 py-0.5 text-xs font-semibold ${
              LEVEL_STYLES[offer.level] || LEVEL_STYLES.Beginner
            }`}
          >
            {offer.level}
          </span>
        </div>

        {/* Title & Description */}
        <h3 className="text-base font-bold leading-snug text-slate-900 dark:text-white">
          {offer.title}
        </h3>
        {!compactMode && (
          <p className="mt-1.5 line-clamp-2 text-sm text-slate-600 dark:text-slate-400">
            {offer.description}
          </p>
        )}

        {/* Mentor & Rating */}
        <div
          className={`flex items-center justify-between border-t border-slate-100 text-sm dark:border-slate-800 ${
            compactMode ? 'mt-2.5 pt-2' : 'mt-4 pt-3'
          }`}
        >
          <div className="flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
            <UserCheck className="h-4 w-4 text-slate-400" />
            <span className="font-medium">{offer.mentorName}</span>
            {isOwnOffer && (
              <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                You
              </span>
            )}
          </div>
          <div className="flex items-center gap-1 font-semibold text-amber-500">
            <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
            <span className="text-slate-800 dark:text-slate-200">
              {offer.ratingCount > 0 ? offer.averageRating.toFixed(1) : 'New'}
            </span>
            {offer.ratingCount > 0 && (
              <span className="text-xs font-normal text-slate-400">({offer.ratingCount})</span>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Stats + Action */}
      <div className={compactMode ? 'mt-3 space-y-2' : 'mt-4 space-y-3'}>
        <div className="grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-2 text-center text-xs dark:bg-slate-800/70">
          <div className="flex flex-col items-center">
            <span className="flex items-center gap-1 font-bold text-slate-800 dark:text-slate-100">
              <Clock className="h-3.5 w-3.5 text-brand-500" />
              {offer.duration}m
            </span>
            <span className="text-[11px] text-slate-500 dark:text-slate-400">Duration</span>
          </div>
          <div className="flex flex-col items-center border-x border-slate-200 dark:border-slate-700">
            <span className="flex items-center gap-1 font-bold text-slate-800 dark:text-slate-100">
              <Coins className="h-3.5 w-3.5 text-emerald-500" />
              {offer.creditCost} cr
            </span>
            <span className="text-[11px] text-slate-500 dark:text-slate-400">Cost</span>
          </div>
          <div className="flex flex-col items-center">
            <span
              className={`flex items-center gap-1 font-bold ${
                isFullyBooked
                  ? 'text-rose-600 dark:text-rose-400'
                  : 'text-slate-800 dark:text-slate-100'
              }`}
            >
              <Calendar className="h-3.5 w-3.5 text-amber-500" />
              {openSlots}
            </span>
            <span className="text-[11px] text-slate-500 dark:text-slate-400">Open Slots</span>
          </div>
        </div>

        {isFullyBooked ? (
          <button
            type="button"
            disabled
            className="w-full cursor-not-allowed rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-sm font-bold text-rose-600 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-400"
          >
            Fully Booked
          </button>
        ) : isOwnOffer ? (
          <button
            type="button"
            onClick={() => onSelectOffer(offer)}
            className="w-full rounded-xl border border-slate-200 bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
          >
            Your Offer (Cannot Book)
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onSelectOffer(offer)}
            className="w-full rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:ring-offset-2 dark:focus:ring-offset-slate-900"
          >
            View Slots & Book
          </button>
        )}
      </div>
    </article>
  );
}
