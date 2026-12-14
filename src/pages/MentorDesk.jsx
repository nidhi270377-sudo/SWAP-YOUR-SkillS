import {
  AlertCircle,
  CalendarPlus,
  CheckCircle2,
  Clock,
  GraduationCap,
  Plus,
  Trash2,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import EmptyState from '../components/EmptyState';
import { useSkillSwap } from '../context/SkillSwapContext';
import { getOpenSlotsCount } from '../services/offerService';
import { ALLOWED_CATEGORIES, ALLOWED_DURATIONS, ALLOWED_LEVELS } from '../utils/validators';

function toLocalDateTimeInput(date) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
}

function toLocalDateKey(date) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/**
 * Reliable 4-part slot picker (Day, Hour, Minute, AM/PM) that avoids
 * Chrome's native datetime-local incomplete "--" AM/PM validation trap.
 */
function SlotDateTimePicker({ value, onChange, now = new Date() }) {
  const parsed = useMemo(() => {
    const d = value ? new Date(value) : new Date(now.getTime() + 24 * 60 * 60 * 1000);
    return Number.isNaN(d.getTime()) ? new Date(now.getTime() + 24 * 60 * 60 * 1000) : d;
  }, [value, now]);

  const dateKey = toLocalDateKey(parsed);
  const hours24 = parsed.getHours();
  const minutes = parsed.getMinutes();
  const period = hours24 >= 12 ? 'PM' : 'AM';
  const hour12 = hours24 % 12 === 0 ? 12 : hours24 % 12;

  const dayOptions = useMemo(() => {
    const opts = Array.from({ length: 8 }, (_, offset) => {
      const d = new Date(now);
      d.setHours(0, 0, 0, 0);
      d.setDate(d.getDate() + offset);
      const key = toLocalDateKey(d);
      const formatted = d.toLocaleDateString(undefined, {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
      });
      const label =
        offset === 0
          ? `Today (${formatted})`
          : offset === 1
          ? `Tomorrow (${formatted})`
          : formatted;
      return { key, label };
    });

    if (!opts.some((o) => o.key === dateKey)) {
      opts.unshift({ key: dateKey, label: dateKey });
    }
    return opts;
  }, [now, dateKey]);

  const minuteOptions = useMemo(() => {
    const base = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55];
    if (!base.includes(minutes)) {
      base.push(minutes);
      base.sort((a, b) => a - b);
    }
    return base;
  }, [minutes]);

  const emitChange = (nextDateKey, nextHour12, nextMin, nextPeriod) => {
    const [y, m, d] = nextDateKey.split('-').map(Number);
    let h24 = Number(nextHour12) % 12;
    if (nextPeriod === 'PM') h24 += 12;
    const nextDate = new Date(y, m - 1, d, h24, Number(nextMin), 0, 0);
    onChange(toLocalDateTimeInput(nextDate));
  };

  return (
    <div className="flex flex-1 flex-wrap items-center gap-1.5">
      <select
        aria-label="Slot date"
        value={dateKey}
        onChange={(e) => emitChange(e.target.value, hour12, minutes, period)}
        className="min-w-[140px] flex-1 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-medium text-slate-900 focus:border-brand-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
      >
        {dayOptions.map((opt) => (
          <option key={opt.key} value={opt.key}>
            {opt.label}
          </option>
        ))}
      </select>

      <div className="flex items-center gap-1">
        <select
          aria-label="Slot hour"
          value={hour12}
          onChange={(e) => emitChange(dateKey, Number(e.target.value), minutes, period)}
          className="rounded-xl border border-slate-200 bg-slate-50 px-2 py-2 text-xs font-medium text-slate-900 focus:border-brand-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
        >
          {[12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((h) => (
            <option key={h} value={h}>
              {String(h).padStart(2, '0')}
            </option>
          ))}
        </select>
        <span className="text-xs font-bold text-slate-400">:</span>
        <select
          aria-label="Slot minute"
          value={minutes}
          onChange={(e) => emitChange(dateKey, hour12, Number(e.target.value), period)}
          className="rounded-xl border border-slate-200 bg-slate-50 px-2 py-2 text-xs font-medium text-slate-900 focus:border-brand-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
        >
          {minuteOptions.map((m) => (
            <option key={m} value={m}>
              {String(m).padStart(2, '0')}
            </option>
          ))}
        </select>
        <select
          aria-label="Slot AM or PM"
          value={period}
          onChange={(e) => emitChange(dateKey, hour12, minutes, e.target.value)}
          className="rounded-xl border border-slate-200 bg-slate-50 px-2 py-2 text-xs font-semibold text-slate-900 focus:border-brand-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
        >
          <option value="AM">AM</option>
          <option value="PM">PM</option>
        </select>
      </div>
    </div>
  );
}

export default function MentorDesk() {
  const {
    users,
    offers,
    bookings,
    now,
    currentUser,
    createOffer,
    addSlotToOffer,
    completeSession,
  } = useSkillSwap();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState(ALLOWED_CATEGORIES[0]);
  const [level, setLevel] = useState(ALLOWED_LEVELS[0]);
  const [duration, setDuration] = useState(30);
  const [creditCost, setCreditCost] = useState(2);
  const [slots, setSlots] = useState([
    { startTime: toLocalDateTimeInput(new Date(Date.now() + 24 * 60 * 60 * 1000)) },
  ]);
  const [formErrors, setFormErrors] = useState([]);
  const [formSuccess, setFormSuccess] = useState('');

  // Dynamic slot addition state for existing offers
  const [addingOfferId, setAddingOfferId] = useState(null);
  const [newSlotValue, setNewSlotValue] = useState(() =>
    toLocalDateTimeInput(new Date(Date.now() + 24 * 60 * 60 * 1000))
  );

  const mentorOffers = useMemo(
    () => offers.filter((o) => o.mentorId === currentUser.id),
    [offers, currentUser.id]
  );

  const mentorBookings = useMemo(() => {
    return bookings
      .filter((b) => b.mentorId === currentUser.id)
      .map((booking) => {
        const offer = offers.find((o) => o.id === booking.offerId);
        const slot = offer?.slots?.find((s) => s.id === booking.slotId);
        const learner = users.find((u) => u.id === booking.learnerId);
        return {
          booking,
          offer,
          slot,
          learnerName: learner?.name || 'Learner',
          startMs: slot ? new Date(slot.startTime).getTime() : 0,
        };
      })
      .sort((a, b) => a.startMs - b.startMs);
  }, [bookings, offers, users, currentUser.id]);

  const handleAddSlot = () => {
    const nextDate = new Date(Date.now() + (slots.length + 1) * 24 * 60 * 60 * 1000);
    setSlots((prev) => [...prev, { startTime: toLocalDateTimeInput(nextDate) }]);
  };

  const handleQuickPresetSlot = (minutesAhead) => {
    const target = new Date(Date.now() + minutesAhead * 60 * 1000);
    setSlots((prev) => [...prev, { startTime: toLocalDateTimeInput(target) }]);
  };

  const handleSlotChange = (index, value) => {
    setSlots((prev) => prev.map((s, idx) => (idx === index ? { ...s, startTime: value } : s)));
  };

  const handleRemoveSlot = (index) => {
    setSlots((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleCreateOffer = (e) => {
    e.preventDefault();
    setFormErrors([]);
    setFormSuccess('');

    const result = createOffer({
      title,
      description,
      category,
      level,
      duration: Number(duration),
      creditCost: Number(creditCost),
      slots,
    });

    if (!result.success) {
      setFormErrors(result.errors || [result.error]);
      return;
    }

    setFormSuccess(`Offer "${result.offer.title}" is now live in the Marketplace!`);
    setTitle('');
    setDescription('');
    setSlots([{ startTime: toLocalDateTimeInput(new Date(Date.now() + 24 * 60 * 60 * 1000)) }]);
  };

  const handleSaveNewOfferSlot = (offerId) => {
    const res = addSlotToOffer(offerId, newSlotValue);
    if (res.success) {
      setAddingOfferId(null);
    }
  };

  return (
    <div className="grid gap-8 lg:grid-cols-12">
      {/* Left: Create Offer Form */}
      <section className="lg:col-span-5">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-5 flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-950/60 dark:text-brand-400">
              <CalendarPlus className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Create a Skill Offer
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Publish a session as {currentUser.name}
              </p>
            </div>
          </div>

          <form onSubmit={handleCreateOffer} noValidate className="space-y-4">
            <div>
              <label
                htmlFor="offer-title"
                className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Skill Title *
              </label>
              <input
                id="offer-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Tailwind CSS Grid Mastery"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-brand-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div>
              <label
                htmlFor="offer-desc"
                className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Short Description
              </label>
              <textarea
                id="offer-desc"
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="What will students learn in this session?"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 focus:border-brand-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="offer-category"
                  className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Category *
                </label>
                <select
                  id="offer-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 focus:border-brand-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                >
                  {ALLOWED_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="offer-level"
                  className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Level *
                </label>
                <select
                  id="offer-level"
                  value={level}
                  onChange={(e) => setLevel(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 focus:border-brand-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                >
                  {ALLOWED_LEVELS.map((lvl) => (
                    <option key={lvl} value={lvl}>
                      {lvl}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="offer-duration"
                  className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Duration *
                </label>
                <select
                  id="offer-duration"
                  value={duration}
                  onChange={(e) => setDuration(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 focus:border-brand-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                >
                  {ALLOWED_DURATIONS.map((dur) => (
                    <option key={dur} value={dur}>
                      {dur} minutes
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="offer-cost"
                  className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Credit Cost (1–5) *
                </label>
                <input
                  id="offer-cost"
                  type="number"
                  min={1}
                  max={5}
                  value={creditCost}
                  onChange={(e) => setCreditCost(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-brand-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
            </div>

            {/* Time Slots */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Available Time Slots (Next 7 Days) *
                </label>
                <button
                  type="button"
                  onClick={handleAddSlot}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:underline dark:text-brand-400"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Slot
                </button>
              </div>

              {/* Quick preset buttons for easy demo/testing */}
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => handleQuickPresetSlot(2)}
                  className="rounded-md bg-slate-100 px-2 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                >
                  +2 min
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickPresetSlot(90)}
                  className="rounded-md bg-slate-100 px-2 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                >
                  +90 min (&lt;2h rule)
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickPresetSlot(300)}
                  className="rounded-md bg-slate-100 px-2 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                >
                  +5 hrs
                </button>
              </div>

              {slots.length === 0 ? (
                <p className="rounded-xl border border-dashed border-rose-300 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
                  No time slots added. At least 1 slot is required.
                </p>
              ) : (
                <div className="space-y-2">
                  {slots.map((slot, index) => (
                    <div key={index} className="flex items-center gap-2">
                      <SlotDateTimePicker
                        value={slot.startTime}
                        onChange={(val) => handleSlotChange(index, val)}
                        now={now}
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveSlot(index)}
                        aria-label="Remove slot"
                        className="rounded-lg p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Errors & Success */}
            {formErrors.length > 0 && (
              <div className="space-y-1 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-300">
                {formErrors.map((err, idx) => (
                  <p key={idx} className="flex items-start gap-1.5">
                    <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    <span>{err}</span>
                  </p>
                ))}
              </div>
            )}

            {formSuccess && (
              <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-medium text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-300">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{formSuccess}</span>
              </div>
            )}

            <button
              type="submit"
              className="w-full rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700"
            >
              Publish Skill Offer
            </button>
          </form>
        </div>
      </section>

      {/* Right: Bookings on Mentor's Offers & Published Offers */}
      <section className="space-y-6 lg:col-span-7">
        {/* Incoming Bookings */}
        <div className="space-y-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Bookings on Your Offers
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Sorted by scheduled start time. Credits are added only after marking a session
              Completed (allowed after start time).
            </p>
          </div>

          {mentorBookings.length === 0 ? (
            <EmptyState
              icon={GraduationCap}
              title="No bookings on your offers yet"
              description="Switch to another demo member in the top bar and book one of your offers to test teaching & credit payout."
            />
          ) : (
            <div className="space-y-3">
              {mentorBookings.map(({ booking, offer, slot, learnerName, startMs }) => {
                const hasStarted = now.getTime() >= startMs;
                const isBooked = booking.status === 'Booked';

                return (
                  <div
                    key={booking.id}
                    className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-xs font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                          {booking.id}
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            booking.status === 'Completed'
                              ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                              : booking.status === 'Cancelled'
                              ? 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                              : 'bg-brand-100 text-brand-700 dark:bg-brand-950/60 dark:text-brand-300'
                          }`}
                        >
                          {booking.status}
                        </span>
                      </div>
                      <h3 className="mt-1.5 font-bold text-slate-900 dark:text-white">
                        {offer?.title || 'Skill Offer'}
                      </h3>
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                        Learner:{' '}
                        <strong className="text-slate-700 dark:text-slate-200">
                          {learnerName}
                        </strong>{' '}
                        •{' '}
                        {slot
                          ? new Date(slot.startTime).toLocaleString(undefined, {
                              month: 'short',
                              day: 'numeric',
                              hour: 'numeric',
                              minute: '2-digit',
                            })
                          : 'N/A'}{' '}
                        • <strong>+{booking.creditCost} cr</strong>
                      </p>
                    </div>

                    <div className="flex flex-col items-end gap-1">
                      {isBooked ? (
                        <>
                          <button
                            type="button"
                            onClick={() => completeSession(booking.id)}
                            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                              hasStarted
                                ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                                : 'border border-slate-200 bg-slate-100 text-slate-600 hover:bg-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                            }`}
                          >
                            <CheckCircle2 className="h-4 w-4" />
                            Mark Completed
                          </button>
                          {!hasStarted && (
                            <span className="flex items-center gap-1 text-[11px] text-amber-600 dark:text-amber-400">
                              <Clock className="h-3 w-3" />
                              Available after start time
                            </span>
                          )}
                        </>
                      ) : (
                        <span className="text-xs font-medium text-slate-400">
                          {booking.status === 'Completed'
                            ? `+${booking.creditCost} cr credited`
                            : 'Cancelled by learner'}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Mentor's Published Offers with Dynamic Slot Addition */}
        <div className="space-y-3">
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            Your Published Offers ({mentorOffers.length})
          </h3>
          {mentorOffers.length === 0 ? (
            <EmptyState
              icon={CalendarPlus}
              title="No offers published yet"
              description="Use the form on the left to publish your first teaching offer."
            />
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {mentorOffers.map((offer) => {
                const open = getOpenSlotsCount(offer, now);
                const isAdding = addingOfferId === offer.id;

                return (
                  <div
                    key={offer.id}
                    className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
                  >
                    <div>
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-brand-600 dark:text-brand-400">
                          {offer.category} • {offer.level}
                        </span>
                        <span className="font-bold text-slate-700 dark:text-slate-200">
                          {offer.creditCost} cr
                        </span>
                      </div>
                      <p className="mt-1 font-bold text-slate-900 dark:text-white">{offer.title}</p>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        {open} open / {offer.slots.length} total slots • {offer.duration} min
                      </p>
                    </div>

                    <div className="mt-3 border-t border-slate-100 pt-2.5 dark:border-slate-800">
                      {!isAdding ? (
                        <button
                          type="button"
                          onClick={() => {
                            setAddingOfferId(offer.id);
                            setNewSlotValue(
                              toLocalDateTimeInput(new Date(Date.now() + 24 * 60 * 60 * 1000))
                            );
                          }}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:underline dark:text-brand-400"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          Add New Time Slot
                        </button>
                      ) : (
                        <div className="space-y-2">
                          <SlotDateTimePicker
                            value={newSlotValue}
                            onChange={setNewSlotValue}
                            now={now}
                          />
                          <div className="flex gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleSaveNewOfferSlot(offer.id)}
                              className="flex-1 rounded-lg bg-brand-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-brand-700"
                            >
                              Save Slot
                            </button>
                            <button
                              type="button"
                              onClick={() => setAddingOfferId(null)}
                              className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
