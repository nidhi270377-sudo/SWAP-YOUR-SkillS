import {
  CalendarClock,
  Filter,
  Search,
  Sparkles,
  Star,
  TrendingUp,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import BookingModal from '../components/BookingModal';
import EmptyState from '../components/EmptyState';
import MentorLeaderboard from '../components/MentorLeaderboard';
import OfferCard from '../components/OfferCard';
import { useSkillSwap } from '../context/SkillSwapContext';
import { getPersonalizedRecommendations } from '../services/analyticsService';
import { getMentorLeaderboard } from '../services/bookingService';
import { filterAndSortOffers } from '../services/offerService';
import { ALLOWED_CATEGORIES, ALLOWED_LEVELS } from '../utils/validators';

export default function Marketplace({ onNavigateTab }) {
  const { users, offers, bookings, now, compactMode, currentUser, currentBalance, activeBookingsCount } =
    useSkillSwap();

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [level, setLevel] = useState('All');
  const [sortBy, setSortBy] = useState('rating-desc');
  const [selectedOffer, setSelectedOffer] = useState(null);

  const categories = useMemo(() => {
    const set = new Set([...ALLOWED_CATEGORIES, ...offers.map((o) => o.category)]);
    return ['All', ...Array.from(set)];
  }, [offers]);

  const filteredOffers = useMemo(
    () => filterAndSortOffers(offers, { search, category, level, sortBy }),
    [offers, search, category, level, sortBy]
  );

  const recommendedOffers = useMemo(
    () => getPersonalizedRecommendations(offers, bookings, currentUser.id, now),
    [offers, bookings, currentUser.id, now]
  );

  const upcomingBookings = useMemo(() => {
    return bookings
      .filter((b) => b.learnerId === currentUser.id && b.status === 'Booked')
      .map((b) => {
        const offer = offers.find((o) => o.id === b.offerId);
        const slot = offer?.slots?.find((s) => s.id === b.slotId);
        return { booking: b, offer, slot };
      })
      .filter((item) => item.offer && item.slot)
      .sort((a, b) => new Date(a.slot.startTime) - new Date(b.slot.startTime))
      .slice(0, 3);
  }, [bookings, offers, currentUser.id]);

  const leaderboard = useMemo(
    () => getMentorLeaderboard(users, bookings, offers),
    [users, bookings, offers]
  );

  const hasActiveFilters = search !== '' || category !== 'All' || level !== 'All';

  const resetFilters = () => {
    setSearch('');
    setCategory('All');
    setLevel('All');
    setSortBy('rating-desc');
  };

  return (
    <div className="space-y-8">
      {/* Hero Summary Banner */}
      <section className="overflow-hidden rounded-2xl bg-gradient-to-r from-brand-600 via-brand-700 to-brand-800 p-6 text-white shadow-md sm:p-7">
        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur-sm">
              <Sparkles className="h-3.5 w-3.5" />
              Teach 1 hour • Earn credits • Learn from peers
            </span>
            <h2 className="mt-3 text-2xl font-extrabold tracking-tight sm:text-3xl">
              Explore Peer Skill Offers
            </h2>
            <p className="mt-1 max-w-2xl text-sm text-brand-100">
              Signed in as <strong className="text-white">{currentUser.name}</strong>. Browse{' '}
              {offers.length} student-led sessions, book up to 3 active slots, and pay only in time
              credits.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 sm:min-w-[320px]">
            <div className="rounded-xl bg-white/15 p-3 text-center backdrop-blur-sm">
              <p className="text-xs font-medium text-brand-100">Balance</p>
              <p className="mt-0.5 text-xl font-extrabold">{currentBalance} cr</p>
            </div>
            <div className="rounded-xl bg-white/15 p-3 text-center backdrop-blur-sm">
              <p className="text-xs font-medium text-brand-100">Active Bookings</p>
              <p className="mt-0.5 text-xl font-extrabold">{activeBookingsCount}/3</p>
            </div>
            <div className="rounded-xl bg-white/15 p-3 text-center backdrop-blur-sm">
              <p className="text-xs font-medium text-brand-100">Total Offers</p>
              <p className="mt-0.5 text-xl font-extrabold">{offers.length}</p>
            </div>
          </div>
        </div>
      </section>

      {/* Upcoming Sessions Widget (when user has active bookings) */}
      {upcomingBookings.length > 0 && (
        <section className="rounded-2xl border border-brand-200 bg-brand-50/70 p-4 dark:border-brand-900/60 dark:bg-brand-950/30">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-sm font-bold text-brand-950 dark:text-brand-200">
              <CalendarClock className="h-4 w-4 text-brand-600 dark:text-brand-400" />
              Your Upcoming Sessions
            </h3>
            <button
              type="button"
              onClick={() => onNavigateTab('sessions')}
              className="text-xs font-semibold text-brand-600 hover:underline dark:text-brand-400"
            >
              Manage in My Sessions →
            </button>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            {upcomingBookings.map(({ booking, offer, slot }) => (
              <div
                key={booking.id}
                className="rounded-xl border border-brand-100 bg-white p-3 text-xs shadow-sm dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono font-bold text-brand-600 dark:text-brand-400">
                    {booking.id}
                  </span>
                  <span className="font-semibold text-slate-500 dark:text-slate-400">
                    {offer.creditCost} cr
                  </span>
                </div>
                <p className="mt-1 truncate font-bold text-slate-900 dark:text-white">
                  {offer.title}
                </p>
                <p className="mt-0.5 text-slate-500 dark:text-slate-400">
                  {new Date(slot.startTime).toLocaleString(undefined, {
                    month: 'short',
                    day: 'numeric',
                    hour: 'numeric',
                    minute: '2-digit',
                  })}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Search, Filters & Sorting */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="grid gap-3 md:grid-cols-12">
          <div className="relative md:col-span-5">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by skill title or mentor name..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="md:col-span-2">
            <label htmlFor="filter-category" className="sr-only">
              Category
            </label>
            <select
              id="filter-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-medium text-slate-800 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat === 'All' ? 'All Categories' : cat}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <label htmlFor="filter-level" className="sr-only">
              Level
            </label>
            <select
              id="filter-level"
              value={level}
              onChange={(e) => setLevel(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-medium text-slate-800 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              <option value="All">All Levels</option>
              {ALLOWED_LEVELS.map((lvl) => (
                <option key={lvl} value={lvl}>
                  {lvl}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <label htmlFor="sort-offers" className="sr-only">
              Sort Offers
            </label>
            <select
              id="sort-offers"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-medium text-slate-800 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              <option value="rating-desc">Sort: Highest Rating</option>
              <option value="rating-asc">Sort: Lowest Rating</option>
              <option value="cost-asc">Sort: Credit Cost (Low → High)</option>
              <option value="cost-desc">Sort: Credit Cost (High → Low)</option>
            </select>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span className="flex items-center gap-1.5">
            <Filter className="h-3.5 w-3.5" />
            Showing <strong className="text-slate-800 dark:text-slate-200">{filteredOffers.length}</strong> of{' '}
            {offers.length} skill offers
          </span>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="font-semibold text-brand-600 hover:underline dark:text-brand-400"
            >
              Clear filters
            </button>
          )}
        </div>
      </section>

      {/* Offers Grid */}
      {filteredOffers.length === 0 ? (
        <EmptyState
          icon={Search}
          title="No skill offers match your filters"
          description="Try clearing your search text or choosing a different category or skill level."
          actionLabel="Reset All Filters"
          onAction={resetFilters}
        />
      ) : (
        <section
          className={`grid sm:grid-cols-2 lg:grid-cols-3 ${
            compactMode ? 'gap-3.5' : 'gap-5'
          }`}
        >
          {filteredOffers.map((offer) => (
            <OfferCard
              key={offer.id}
              offer={offer}
              currentUserId={currentUser.id}
              onSelectOffer={setSelectedOffer}
            />
          ))}
        </section>
      )}

      {/* Bonus: Recommended Offers + Mentor Leaderboard */}
      <section className="grid gap-6 border-t border-slate-200 pt-8 dark:border-slate-800 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <div className="mb-3 flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-brand-600 dark:text-brand-400" />
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Recommended for {currentUser.name}
            </h3>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            {recommendedOffers.map(({ offer }) => (
              <button
                key={offer.id}
                type="button"
                onClick={() => setSelectedOffer(offer)}
                className="rounded-xl border border-slate-200 bg-white p-4 text-left shadow-sm transition hover:border-brand-300 hover:shadow dark:border-slate-800 dark:bg-slate-900 dark:hover:border-brand-700"
              >
                <span className="text-[11px] font-semibold uppercase text-brand-600 dark:text-brand-400">
                  {offer.category}
                </span>
                <p className="mt-1 line-clamp-2 text-sm font-bold text-slate-900 dark:text-white">
                  {offer.title}
                </p>
                <p className="mt-2 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                  <span>{offer.creditCost} cr</span>
                  <span className="flex items-center gap-1 font-semibold text-amber-500">
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                    {offer.ratingCount > 0 ? offer.averageRating.toFixed(1) : 'New'}
                  </span>
                </p>
              </button>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5">
          <MentorLeaderboard mentors={leaderboard} />
        </div>
      </section>

      {/* Booking Modal */}
      {selectedOffer && (
        <BookingModal
          offer={selectedOffer}
          onClose={() => setSelectedOffer(null)}
          onGoToSessions={() => onNavigateTab('sessions')}
        />
      )}
    </div>
  );
}
