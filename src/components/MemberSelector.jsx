import { ChevronDown, User } from 'lucide-react';
import { useSkillSwap } from '../context/SkillSwapContext';
import { getUserBalance } from '../services/walletService';

export default function MemberSelector() {
  const { users, ledger, selectedUserId, switchUser, currentUser } = useSkillSwap();

  const initials = currentUser?.name
    ?.split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="relative flex items-center gap-2">
      <div
        className={`hidden h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white sm:flex ${
          currentUser?.avatarColor || 'bg-indigo-600'
        }`}
      >
        {initials || <User className="h-4 w-4" />}
      </div>
      <div className="relative">
        <label htmlFor="member-selector" className="sr-only">
          Active Demo Member
        </label>
        <select
          id="member-selector"
          value={selectedUserId}
          onChange={(e) => switchUser(e.target.value)}
          className="appearance-none rounded-lg border border-slate-200 bg-slate-50 py-1.5 pl-3 pr-8 text-sm font-semibold text-slate-800 transition hover:border-slate-300 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
        >
          {users.map((user) => {
            const bal = getUserBalance(user, ledger);
            return (
              <option key={user.id} value={user.id}>
                {user.name} ({bal} cr)
              </option>
            );
          })}
        </select>
        <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
      </div>
    </div>
  );
}
