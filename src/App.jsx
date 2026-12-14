import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, CheckCircle2, Info, Loader2, X } from 'lucide-react';
import { useState } from 'react';
import Navbar from './components/Navbar';
import { SkillSwapProvider, useSkillSwap } from './context/SkillSwapContext';
import Dashboard from './pages/Dashboard';
import Marketplace from './pages/Marketplace';
import MentorDesk from './pages/MentorDesk';
import MySessions from './pages/MySessions';
import Wallet from './pages/Wallet';

function ToastContainer() {
  const { toasts, dismissToast } = useSkillSwap();

  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed bottom-4 right-4 z-50 flex w-full max-w-sm flex-col gap-2 px-4 sm:px-0"
      aria-live="polite"
    >
      <AnimatePresence>
        {toasts.map((toast) => {
          const isSuccess = toast.type === 'success';
          const isError = toast.type === 'error';
          return (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: 12, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.96 }}
              transition={{ duration: 0.2 }}
              className={`flex items-start gap-2.5 rounded-xl border p-3.5 text-sm shadow-lg backdrop-blur-md ${
                isSuccess
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/95 dark:text-emerald-100'
                  : isError
                  ? 'border-rose-200 bg-rose-50 text-rose-900 dark:border-rose-800 dark:bg-rose-950/95 dark:text-rose-100'
                  : 'border-slate-200 bg-white text-slate-800 dark:border-slate-700 dark:bg-slate-800/95 dark:text-slate-100'
              }`}
            >
              {isSuccess ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
              ) : isError ? (
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
              ) : (
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand-600 dark:text-brand-400" />
              )}
              <p className="flex-1 text-xs font-medium leading-relaxed">{toast.message}</p>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                aria-label="Dismiss notification"
                className="rounded p-0.5 opacity-60 hover:opacity-100"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}

function AppShell() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const { isLoading } = useSkillSwap();

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 transition-colors dark:bg-slate-950 dark:text-slate-100">
      <Navbar activeTab={activeTab} onTabChange={setActiveTab} />

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        {isLoading ? (
          <div className="flex min-h-[45vh] flex-col items-center justify-center gap-3">
            <Loader2 className="h-8 w-8 animate-spin text-brand-600" />
            <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
              Restoring demo data...
            </p>
          </div>
        ) : (
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18 }}
            >
              {activeTab === 'dashboard' && <Dashboard onNavigateTab={setActiveTab} />}
              {activeTab === 'marketplace' && <Marketplace onNavigateTab={setActiveTab} />}
              {activeTab === 'wallet' && <Wallet />}
              {activeTab === 'sessions' && <MySessions onNavigateTab={setActiveTab} />}
              {activeTab === 'mentor' && <MentorDesk />}
            </motion.div>
          </AnimatePresence>
        )}
      </main>

      <footer className="border-t border-slate-200 py-5 text-center text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
        SwapYour Skill • Teach one hour. Learn one hour. Every credit reconciled in localStorage.
      </footer>

      <ToastContainer />
    </div>
  );
}

export default function App() {
  return (
    <SkillSwapProvider>
      <AppShell />
    </SkillSwapProvider>
  );
}
