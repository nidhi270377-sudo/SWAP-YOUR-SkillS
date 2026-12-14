import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { STARTING_CREDITS, createSeedData } from '../data/seedData';
import { evaluateUserAchievements } from '../services/achievementService';
import {
  bookSession as bookSessionService,
  cancelSession as cancelSessionService,
  completeSession as completeSessionService,
} from '../services/bookingService';
import {
  addSlotToOffer as addSlotToOfferService,
  createOffer as createOfferService,
} from '../services/offerService';
import { submitRating as submitRatingService } from '../services/ratingService';
import { getUserBalance, getUserLedger, getWalletSummary } from '../services/walletService';
import { generateId } from '../utils/generateBookingId';
import {
  KEYS,
  clearPersistedState,
  loadPersistedState,
  savePersistedState,
  setStoredItem,
} from '../utils/localStorage';

const SkillSwapContext = createContext(null);

export const THEME_PRESETS = [
  { id: 'indigo', label: 'Indigo', swatch: 'bg-indigo-600' },
  { id: 'emerald', label: 'Emerald', swatch: 'bg-emerald-600' },
  { id: 'ocean', label: 'Ocean', swatch: 'bg-sky-600' },
  { id: 'rose', label: 'Rosewood', swatch: 'bg-rose-600' },
  { id: 'amber', label: 'Amber', swatch: 'bg-amber-600' },
];

const AVATAR_COLORS = [
  'bg-indigo-600',
  'bg-emerald-600',
  'bg-sky-600',
  'bg-rose-600',
  'bg-amber-600',
  'bg-violet-600',
];

function initializeAppState() {
  const persisted = loadPersistedState();
  const seed = createSeedData();
  const validAccent = THEME_PRESETS.some((t) => t.id === persisted.themeAccent)
    ? persisted.themeAccent
    : 'indigo';

  const hasPersistedCore =
    Array.isArray(persisted.users) &&
    persisted.users.length > 0 &&
    Array.isArray(persisted.offers) &&
    Array.isArray(persisted.bookings) &&
    Array.isArray(persisted.ledger) &&
    Array.isArray(persisted.ratings);

  if (hasPersistedCore) {
    const validSelected = persisted.users.some((u) => u.id === persisted.selectedUserId)
      ? persisted.selectedUserId
      : persisted.users[0].id;

    return {
      users: persisted.users,
      offers: persisted.offers,
      bookings: persisted.bookings,
      ledger: persisted.ledger,
      ratings: persisted.ratings,
      achievements: persisted.achievements || {},
      activities: Array.isArray(persisted.activities) ? persisted.activities : [],
      selectedUserId: validSelected,
      darkMode: Boolean(persisted.darkMode),
      themeAccent: validAccent,
      compactMode: Boolean(persisted.compactMode),
      rollNumber: persisted.rollNumber || 'CS-2026-042',
    };
  }

  const initialState = {
    ...seed,
    achievements: {},
    activities: [],
  };
  savePersistedState(initialState);
  return {
    ...initialState,
    darkMode: Boolean(persisted.darkMode),
    themeAccent: validAccent,
    compactMode: Boolean(persisted.compactMode),
    rollNumber: persisted.rollNumber || 'CS-2026-042',
  };
}

export function SkillSwapProvider({ children }) {
  const [appState, setAppState] = useState(initializeAppState);
  const [toasts, setToasts] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [now, setNow] = useState(() => new Date());

  // Live clock tick every 15 seconds so time-based rules update dynamically
  useEffect(() => {
    const timer = setInterval(() => {
      setNow(new Date());
    }, 15000);
    return () => clearInterval(timer);
  }, []);

  // Persist core data whenever state updates
  useEffect(() => {
    savePersistedState({
      users: appState.users,
      offers: appState.offers,
      bookings: appState.bookings,
      ledger: appState.ledger,
      ratings: appState.ratings,
      achievements: appState.achievements,
      activities: appState.activities,
      selectedUserId: appState.selectedUserId,
    });
  }, [
    appState.users,
    appState.offers,
    appState.bookings,
    appState.ledger,
    appState.ratings,
    appState.achievements,
    appState.activities,
    appState.selectedUserId,
  ]);

  // Sync dark mode, theme accent, compact mode, and roll number
  useEffect(() => {
    setStoredItem(KEYS.DARK_MODE, appState.darkMode);
    if (typeof document !== 'undefined') {
      document.documentElement.classList.toggle('dark', appState.darkMode);
    }
  }, [appState.darkMode]);

  useEffect(() => {
    setStoredItem(KEYS.THEME_ACCENT, appState.themeAccent);
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('data-theme', appState.themeAccent);
    }
  }, [appState.themeAccent]);

  useEffect(() => {
    setStoredItem(KEYS.COMPACT_MODE, appState.compactMode);
  }, [appState.compactMode]);

  useEffect(() => {
    setStoredItem(KEYS.ROLL_NUMBER, appState.rollNumber);
  }, [appState.rollNumber]);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback(
    (message, type = 'info') => {
      const id = generateId('TST');
      setToasts((prev) => [...prev, { id, message, type }]);
      setTimeout(() => {
        dismissToast(id);
      }, 4500);
    },
    [dismissToast]
  );

  const currentUser = useMemo(
    () => appState.users.find((u) => u.id === appState.selectedUserId) || appState.users[0],
    [appState.users, appState.selectedUserId]
  );

  const currentBalance = useMemo(
    () => getUserBalance(currentUser, appState.ledger),
    [currentUser, appState.ledger]
  );

  const currentUserLedger = useMemo(
    () => getUserLedger(appState.ledger, currentUser?.id),
    [appState.ledger, currentUser]
  );

  const walletSummary = useMemo(
    () => getWalletSummary(currentUser, appState.ledger),
    [currentUser, appState.ledger]
  );

  const activeBookingsCount = useMemo(
    () =>
      appState.bookings.filter(
        (b) => b.learnerId === currentUser?.id && b.status === 'Booked'
      ).length,
    [appState.bookings, currentUser]
  );

  const currentUserAchievements = useMemo(
    () =>
      evaluateUserAchievements(
        currentUser?.id,
        appState,
        appState.achievements,
        now
      ).evaluated,
    [currentUser?.id, appState, now]
  );

  const switchUser = useCallback(
    (userId) => {
      const target = appState.users.find((u) => u.id === userId);
      if (!target) return;
      setAppState((prev) => ({ ...prev, selectedUserId: userId }));
      addToast(`Switched active member to ${target.name}`, 'info');
    },
    [appState.users, addToast]
  );

  const addMember = useCallback(
    ({ name, role = 'Peer Learner & Mentor' }) => {
      const trimmedName = (name || '').trim();
      if (trimmedName.length < 2) {
        addToast('Member name must be at least 2 characters.', 'error');
        return { success: false, error: 'Member name must be at least 2 characters.' };
      }
      const duplicate = appState.users.some(
        (u) => u.name.toLowerCase() === trimmedName.toLowerCase()
      );
      if (duplicate) {
        addToast('A member with that name already exists.', 'error');
        return { success: false, error: 'A member with that name already exists.' };
      }

      const newUser = {
        id: generateId('USR'),
        name: trimmedName,
        role: (role || '').trim() || 'Peer Learner & Mentor',
        avatarColor: AVATAR_COLORS[appState.users.length % AVATAR_COLORS.length],
        startingCredits: STARTING_CREDITS,
      };

      setAppState((prev) => ({
        ...prev,
        users: [...prev.users, newUser],
        selectedUserId: newUser.id,
      }));
      addToast(
        `Added ${newUser.name} with ${STARTING_CREDITS} starting credits!`,
        'success'
      );
      return { success: true, user: newUser };
    },
    [appState.users, addToast]
  );

  const toggleDarkMode = useCallback(() => {
    setAppState((prev) => ({ ...prev, darkMode: !prev.darkMode }));
  }, []);

  const setThemeAccent = useCallback(
    (themeAccent) => {
      setAppState((prev) => ({ ...prev, themeAccent }));
      const label = THEME_PRESETS.find((t) => t.id === themeAccent)?.label || themeAccent;
      addToast(`Theme updated to ${label}`, 'info');
    },
    [addToast]
  );

  const toggleCompactMode = useCallback(() => {
    setAppState((prev) => ({ ...prev, compactMode: !prev.compactMode }));
  }, []);

  const updateRollNumber = useCallback((value) => {
    setAppState((prev) => ({ ...prev, rollNumber: value }));
  }, []);

  const appendActivity = useCallback((prevActivities, event) => {
    return [{ id: generateId('ACT'), date: new Date().toISOString(), ...event }, ...prevActivities].slice(
      0,
      50
    );
  }, []);

  const syncAchievementsForUsers = useCallback(
    (userIds, nextState, existingMap, notifyUserId) => {
      let updatedMap = existingMap || {};
      const unlockedForActive = [];

      userIds.forEach((uid) => {
        if (!uid) return;
        const evalRes = evaluateUserAchievements(uid, nextState, updatedMap);
        updatedMap = evalRes.updatedMap;
        if (uid === notifyUserId && evalRes.newlyUnlocked.length > 0) {
          unlockedForActive.push(...evalRes.newlyUnlocked);
        }
      });

      unlockedForActive.forEach((badge) => {
        addToast(`Achievement Unlocked: ${badge.title}!`, 'success');
      });

      return updatedMap;
    },
    [addToast]
  );

  const bookSession = useCallback(
    (offerId, slotId) => {
      const currentTime = new Date();
      const result = bookSessionService(appState, {
        learnerId: currentUser.id,
        offerId,
        slotId,
        now: currentTime,
      });

      if (!result.success) {
        addToast(result.error, 'error');
        return result;
      }

      const offer = result.offers.find((o) => o.id === offerId);
      const nextCoreState = {
        ...appState,
        offers: result.offers,
        bookings: result.bookings,
        ledger: result.ledger,
      };
      const nextAchievements = syncAchievementsForUsers(
        [currentUser.id],
        nextCoreState,
        appState.achievements,
        currentUser.id
      );

      setAppState((prev) => ({
        ...prev,
        offers: result.offers,
        bookings: result.bookings,
        ledger: result.ledger,
        achievements: nextAchievements,
        activities: appendActivity(prev.activities, {
          type: 'booking',
          userId: currentUser.id,
          actorName: currentUser.name,
          bookingId: result.booking.id,
          title: `${currentUser.name} booked "${offer?.title}"`,
          meta: `-${result.booking.creditCost} cr • ${offer?.mentorName}`,
        }),
      }));
      addToast(`Booking confirmed! ID: ${result.booking.id}`, 'success');
      return result;
    },
    [appState, currentUser, addToast, appendActivity, syncAchievementsForUsers]
  );

  const cancelSession = useCallback(
    (bookingId) => {
      const currentTime = new Date();
      const result = cancelSessionService(appState, {
        userId: currentUser.id,
        bookingId,
        now: currentTime,
      });

      if (!result.success) {
        addToast(result.error, 'error');
        return result;
      }

      const offer = result.offers.find((o) => o.id === result.booking.offerId);
      const { refundAmount, isFullRefund } = result.refundInfo;

      setAppState((prev) => ({
        ...prev,
        offers: result.offers,
        bookings: result.bookings,
        ledger: result.ledger,
        activities: appendActivity(prev.activities, {
          type: 'refund',
          userId: currentUser.id,
          actorName: currentUser.name,
          bookingId,
          title: `${currentUser.name} cancelled "${offer?.title || bookingId}"`,
          meta: `+${refundAmount} cr (${isFullRefund ? 'Full' : '50%'} refund)`,
        }),
      }));

      addToast(
        `Session ${bookingId} cancelled. ${
          isFullRefund ? 'Full' : '50% rounded-down'
        } refund of ${refundAmount} credit${refundAmount === 1 ? '' : 's'} credited.`,
        'success'
      );
      return result;
    },
    [appState, currentUser, addToast, appendActivity]
  );

  const completeSession = useCallback(
    (bookingId) => {
      const currentTime = new Date();
      const result = completeSessionService(appState, {
        mentorId: currentUser.id,
        bookingId,
        now: currentTime,
      });

      if (!result.success) {
        addToast(result.error, 'error');
        return result;
      }

      const offer = appState.offers.find((o) => o.id === result.booking.offerId);
      const nextCoreState = {
        ...appState,
        bookings: result.bookings,
        ledger: result.ledger,
      };
      const nextAchievements = syncAchievementsForUsers(
        [currentUser.id, result.booking.learnerId],
        nextCoreState,
        appState.achievements,
        currentUser.id
      );

      setAppState((prev) => ({
        ...prev,
        bookings: result.bookings,
        ledger: result.ledger,
        achievements: nextAchievements,
        activities: appendActivity(prev.activities, {
          type: 'completed',
          userId: currentUser.id,
          actorName: currentUser.name,
          bookingId,
          title: `${currentUser.name} completed "${offer?.title || bookingId}"`,
          meta: `+${result.booking.creditCost} cr earned`,
        }),
      }));

      addToast(
        `Session ${bookingId} marked completed! +${result.booking.creditCost} credits added to your wallet.`,
        'success'
      );
      return result;
    },
    [appState, currentUser, addToast, appendActivity, syncAchievementsForUsers]
  );

  const createOffer = useCallback(
    (offerInput) => {
      const currentTime = new Date();
      const result = createOfferService(appState.offers, currentUser, offerInput, currentTime);

      if (!result.success) {
        addToast(result.error, 'error');
        return result;
      }

      setAppState((prev) => ({
        ...prev,
        offers: result.offers,
        activities: appendActivity(prev.activities, {
          type: 'offer_created',
          userId: currentUser.id,
          actorName: currentUser.name,
          offerId: result.offer.id,
          title: `${currentUser.name} published "${result.offer.title}"`,
          meta: `${result.offer.category} • ${result.offer.creditCost} cr`,
        }),
      }));
      addToast(`Published offer "${result.offer.title}"`, 'success');
      return result;
    },
    [appState.offers, currentUser, addToast, appendActivity]
  );

  const addSlotToOffer = useCallback(
    (offerId, startTime) => {
      const currentTime = new Date();
      const result = addSlotToOfferService(
        appState.offers,
        currentUser.id,
        offerId,
        startTime,
        currentTime
      );

      if (!result.success) {
        addToast(result.error, 'error');
        return result;
      }

      setAppState((prev) => ({
        ...prev,
        offers: result.offers,
      }));
      addToast('Added new available time slot to your offer.', 'success');
      return result;
    },
    [appState.offers, currentUser.id, addToast]
  );

  const submitRating = useCallback(
    (bookingId, score) => {
      const currentTime = new Date();
      const result = submitRatingService(appState, {
        userId: currentUser.id,
        bookingId,
        score,
        now: currentTime,
      });

      if (!result.success) {
        addToast(result.error, 'error');
        return result;
      }

      const booking = appState.bookings.find((b) => b.id === bookingId);
      const offer = result.offers.find((o) => o.id === booking?.offerId);
      const nextCoreState = {
        ...appState,
        offers: result.offers,
        ratings: result.ratings,
      };
      const nextAchievements = syncAchievementsForUsers(
        [booking?.mentorId, currentUser.id],
        nextCoreState,
        appState.achievements,
        currentUser.id
      );

      setAppState((prev) => ({
        ...prev,
        offers: result.offers,
        ratings: result.ratings,
        achievements: nextAchievements,
        activities: appendActivity(prev.activities, {
          type: 'rating',
          userId: currentUser.id,
          actorName: currentUser.name,
          bookingId,
          title: `${currentUser.name} rated "${offer?.title || 'Session'}" ${score}/5 ★`,
          meta: `Mentor: ${offer?.mentorName || ''}`,
        }),
      }));
      addToast(`Thanks! Rated ${score}/5 stars.`, 'success');
      return result;
    },
    [appState, currentUser, addToast, appendActivity, syncAchievementsForUsers]
  );

  const resetDemo = useCallback(() => {
    setIsLoading(true);
    clearPersistedState();
    const freshSeed = createSeedData();
    const resetCore = {
      ...freshSeed,
      achievements: {},
      activities: [],
    };
    savePersistedState(resetCore);
    setAppState((prev) => ({
      ...resetCore,
      darkMode: prev.darkMode,
      themeAccent: prev.themeAccent,
      compactMode: prev.compactMode,
      rollNumber: prev.rollNumber,
    }));
    setTimeout(() => {
      setIsLoading(false);
      addToast('Demo data restored to initial state (10 credits per member).', 'info');
    }, 180);
  }, [addToast]);

  const value = {
    ...appState,
    now,
    currentUser,
    currentBalance,
    currentUserLedger,
    walletSummary,
    activeBookingsCount,
    currentUserAchievements,
    toasts,
    isLoading,
    switchUser,
    addMember,
    toggleDarkMode,
    setThemeAccent,
    toggleCompactMode,
    updateRollNumber,
    bookSession,
    cancelSession,
    completeSession,
    createOffer,
    addSlotToOffer,
    submitRating,
    resetDemo,
    addToast,
    dismissToast,
  };

  return <SkillSwapContext.Provider value={value}>{children}</SkillSwapContext.Provider>;
}

export function useSkillSwap() {
  const ctx = useContext(SkillSwapContext);
  if (!ctx) {
    throw new Error('useSkillSwap must be used within a SkillSwapProvider');
  }
  return ctx;
}
