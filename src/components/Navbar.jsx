import {
  BookOpen,
  CalendarCheck,
  Check,
  GraduationCap,
  LayoutDashboard,
  Moon,
  Palette,
  RotateCcw,
  Sun,
  UserPlus,
  Wallet as WalletIcon,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { THEME_PRESETS, useSkillSwap } from '../context/SkillSwapContext';
import MemberSelector from './MemberSelector';

const TABS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'marketplace', label: 'Marketplace', icon: BookOpen },
  { id: 'wallet', label: 'Wallet', icon: WalletIcon },
  { id: 'sessions', label: 'My Sessions', icon: CalendarCheck },
  { id: 'mentor', label: 'Mentor Desk', icon: GraduationCap },
];

export default function Navbar({ activeTab, onTabChange }) {
  const {
    currentBalance,
    activeBookingsCount,
    darkMode,
    toggleDarkMode,
    themeAccent,
    setThemeAccent,
    compactMode,
    toggleCompactMode,
    resetDemo,
    rollNumber,
    updateRollNumber,
    addMember,
  } = useSkillSwap();

  const [editingRoll, setEditingRoll] = useState(false);
  const [rollDraft, setRollDraft] = useState(rollNumber);
  const [studioOpen, setStudioOpen] = useState(false);
  const [newMemberName, setNewMemberName] = useState('');
  const [newMemberRole, setNewMemberRole] = useState('');

  const studioRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (studioRef.current && !studioRef.current.contains(e.target)) {
        setStudioOpen(false);
      }
    };
    if (studioOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [studioOpen]);

  const handleSaveRoll = (e) => {
    e.preventDefault();
    const trimmed = rollDraft.trim();
    if (trimmed) {
      updateRollNumber(trimmed);
    }
    setEditingRoll(false);
  };

  const handleCreateMember = (e) => {
    e.preventDefault();
    const res = addMember({ name: newMemberName, role: newMemberRole });
    if (res.success) {
      setNewMemberName('');
      setNewMemberRole('');
    }
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/90 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/90">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3 py-3">
          {/* Brand + Roll Number */}
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-brand-600 to-brand-700 text-white shadow-sm">
              <GraduationCap className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-white">
                  SwapYour Skill
                </h1>
                {!editingRoll ? (
                  <button
                    type="button"
                    onClick={() => {
                      setRollDraft(rollNumber);
                      setEditingRoll(true);
                    }}
                    title="Click to edit roll number"
                    className="rounded-full border border-brand-200 bg-brand-50 px-2.5 py-0.5 text-xs font-semibold text-brand-700 transition hover:bg-brand-100 dark:border-brand-800 dark:bg-brand-950/60 dark:text-brand-300"
                  >
                    Roll No: {rollNumber}
                  </button>
                ) : (
                  <form onSubmit={handleSaveRoll} className="flex items-center gap-1">
                    <input
                      type="text"
                      value={rollDraft}
                      onChange={(e) => setRollDraft(e.target.value)}
                      className="w-28 rounded-md border border-brand-300 bg-white px-2 py-0.5 text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-500 dark:border-brand-700 dark:bg-slate-800 dark:text-white"
                      autoFocus
                    />
                    <button
                      type="submit"
                      className="rounded bg-brand-600 px-2 py-0.5 text-xs font-semibold text-white hover:bg-brand-700"
                    >
                      Save
                    </button>
                  </form>
                )}
              </div>
              <p className="hidden text-xs text-slate-500 dark:text-slate-400 sm:block">
                Peer Skill Exchange & Time-Credit Platform
              </p>
            </div>
          </div>

          {/* Right Controls: Member Selector, Balance, Theme Studio, Dark Mode, Reset */}
          <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
            <MemberSelector />

            <button
              type="button"
              onClick={() => onTabChange('wallet')}
              className="flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-sm font-bold text-emerald-700 transition hover:bg-emerald-100 dark:border-emerald-800/70 dark:bg-emerald-950/50 dark:text-emerald-300"
              title="View Credit Wallet"
            >
              <WalletIcon className="h-4 w-4" />
              <span>{currentBalance} cr</span>
            </button>

            {/* Theme & Dynamic Customizer Popover */}
            <div className="relative" ref={studioRef}>
              <button
                type="button"
                onClick={() => setStudioOpen((prev) => !prev)}
                aria-expanded={studioOpen}
                aria-label="Customize theme and members"
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-2 text-xs font-semibold transition ${
                  studioOpen
                    ? 'border-brand-500 bg-brand-50 text-brand-700 dark:border-brand-500 dark:bg-brand-950/60 dark:text-brand-300'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
                }`}
                title="Theme & Dynamic Controls"
              >
                <Palette className="h-4 w-4 text-brand-600 dark:text-brand-400" />
                <span className="hidden md:inline">Customize</span>
              </button>

              {studioOpen && (
                <div className="absolute right-0 mt-2 w-80 origin-top-right rounded-2xl border border-slate-200 bg-white p-4 shadow-xl dark:border-slate-700 dark:bg-slate-900">
                  <div className="space-y-4">
                    {/* Accent Theme Swatches */}
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Accent Theme
                      </p>
                      <div className="mt-2 grid grid-cols-5 gap-2">
                        {THEME_PRESETS.map((preset) => {
                          const active = themeAccent === preset.id;
                          return (
                            <button
                              key={preset.id}
                              type="button"
                              onClick={() => setThemeAccent(preset.id)}
                              title={preset.label}
                              className={`flex flex-col items-center gap-1 rounded-xl border p-1.5 text-[11px] font-medium transition ${
                                active
                                  ? 'border-brand-500 bg-brand-50 text-brand-700 dark:bg-brand-950/50 dark:text-brand-300'
                                  : 'border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
                              }`}
                            >
                              <span
                                className={`flex h-5 w-5 items-center justify-center rounded-full text-white ${preset.swatch}`}
                              >
                                {active && <Check className="h-3 w-3" />}
                              </span>
                              <span className="truncate">{preset.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Layout Density */}
                    <div className="flex items-center justify-between border-t border-slate-100 pt-3 dark:border-slate-800">
                      <div>
                        <p className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                          Compact Card Density
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          Tighter spacing to see more offers at once
                        </p>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={compactMode}
                        onClick={toggleCompactMode}
                        className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                          compactMode ? 'bg-brand-600' : 'bg-slate-300 dark:bg-slate-700'
                        }`}
                      >
                        <span
                          className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition ${
                            compactMode ? 'translate-x-4' : 'translate-x-0'
                          }`}
                        />
                      </button>
                    </div>

                    {/* Dynamic New Member Form */}
                    <form
                      onSubmit={handleCreateMember}
                      className="space-y-2 border-t border-slate-100 pt-3 dark:border-slate-800"
                    >
                      <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        <UserPlus className="h-3.5 w-3.5 text-brand-600 dark:text-brand-400" />
                        Add New Member (10 Credits)
                      </p>
                      <input
                        type="text"
                        value={newMemberName}
                        onChange={(e) => setNewMemberName(e.target.value)}
                        placeholder="Student name (e.g. Maya Patel)"
                        className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-900 focus:border-brand-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                      />
                      <div className="flex gap-1.5">
                        <input
                          type="text"
                          value={newMemberRole}
                          onChange={(e) => setNewMemberRole(e.target.value)}
                          placeholder="Skill focus (optional)"
                          className="flex-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-900 focus:border-brand-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                        />
                        <button
                          type="submit"
                          className="rounded-lg bg-brand-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-brand-700"
                        >
                          Add
                        </button>
                      </div>
                    </form>
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={toggleDarkMode}
              aria-label="Toggle dark mode"
              className="rounded-lg border border-slate-200 bg-white p-2 text-slate-600 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
            >
              {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={resetDemo}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              title="Restore initial seed data"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Reset Demo</span>
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <nav className="-mb-px flex gap-1 overflow-x-auto pb-px" aria-label="Primary">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onTabChange(tab.id)}
                className={`inline-flex shrink-0 items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-semibold transition ${
                  isActive
                    ? 'border-brand-600 text-brand-600 dark:border-brand-400 dark:text-brand-400'
                    : 'border-transparent text-slate-600 hover:border-slate-300 hover:text-slate-900 dark:text-slate-400 dark:hover:border-slate-700 dark:hover:text-slate-200'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{tab.label}</span>
                {tab.id === 'sessions' && activeBookingsCount > 0 && (
                  <span className="rounded-full bg-brand-100 px-2 py-0.5 text-xs font-bold text-brand-700 dark:bg-brand-950 dark:text-brand-300">
                    {activeBookingsCount}/3
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
