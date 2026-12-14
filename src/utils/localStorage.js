const KEYS = {
  USERS: 'swapyourskill_users',
  OFFERS: 'swapyourskill_offers',
  BOOKINGS: 'swapyourskill_bookings',
  LEDGER: 'swapyourskill_ledger',
  RATINGS: 'swapyourskill_ratings',
  ACHIEVEMENTS: 'swapyourskill_achievements',
  ACTIVITIES: 'swapyourskill_activities',
  SELECTED_USER: 'swapyourskill_selected_user',
  DARK_MODE: 'swapyourskill_dark_mode',
  THEME_ACCENT: 'swapyourskill_theme_accent',
  COMPACT_MODE: 'swapyourskill_compact_mode',
  ROLL_NUMBER: 'swapyourskill_roll_number',
};

function hasStorage() {
  try {
    return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
  } catch {
    return false;
  }
}

export function getStoredItem(key, fallback = null) {
  if (!hasStorage()) return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === null) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export function setStoredItem(key, value) {
  if (!hasStorage()) return false;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function removeStoredItem(key) {
  if (!hasStorage()) return false;
  try {
    window.localStorage.removeItem(key);
    return true;
  } catch {
    return false;
  }
}

export function loadPersistedState() {
  return {
    users: getStoredItem(KEYS.USERS, null),
    offers: getStoredItem(KEYS.OFFERS, null),
    bookings: getStoredItem(KEYS.BOOKINGS, null),
    ledger: getStoredItem(KEYS.LEDGER, null),
    ratings: getStoredItem(KEYS.RATINGS, null),
    achievements: getStoredItem(KEYS.ACHIEVEMENTS, null),
    activities: getStoredItem(KEYS.ACTIVITIES, null),
    selectedUserId: getStoredItem(KEYS.SELECTED_USER, null),
    darkMode: getStoredItem(KEYS.DARK_MODE, false),
    themeAccent: getStoredItem(KEYS.THEME_ACCENT, 'indigo'),
    compactMode: getStoredItem(KEYS.COMPACT_MODE, false),
    rollNumber: getStoredItem(KEYS.ROLL_NUMBER, null),
  };
}

export function savePersistedState({
  users,
  offers,
  bookings,
  ledger,
  ratings,
  achievements,
  activities,
  selectedUserId,
}) {
  if (users !== undefined) setStoredItem(KEYS.USERS, users);
  if (offers !== undefined) setStoredItem(KEYS.OFFERS, offers);
  if (bookings !== undefined) setStoredItem(KEYS.BOOKINGS, bookings);
  if (ledger !== undefined) setStoredItem(KEYS.LEDGER, ledger);
  if (ratings !== undefined) setStoredItem(KEYS.RATINGS, ratings);
  if (achievements !== undefined) setStoredItem(KEYS.ACHIEVEMENTS, achievements);
  if (activities !== undefined) setStoredItem(KEYS.ACTIVITIES, activities);
  if (selectedUserId !== undefined) setStoredItem(KEYS.SELECTED_USER, selectedUserId);
}

export function clearPersistedState() {
  const keepKeys = new Set([
    KEYS.DARK_MODE,
    KEYS.THEME_ACCENT,
    KEYS.COMPACT_MODE,
    KEYS.ROLL_NUMBER,
  ]);
  Object.values(KEYS).forEach((key) => {
    if (!keepKeys.has(key)) {
      removeStoredItem(key);
    }
  });
}

export { KEYS };
