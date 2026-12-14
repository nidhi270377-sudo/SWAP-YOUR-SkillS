import { Download } from 'lucide-react';
import { useMemo, useState } from 'react';
import LedgerTable from '../components/LedgerTable';
import WalletCard from '../components/WalletCard';
import { useSkillSwap } from '../context/SkillSwapContext';
import { buildLedgerCsv } from '../services/walletService';
import { downloadCsvFile } from '../utils/csvExport';

const FILTER_TYPES = ['all', 'booking', 'refund', 'earning'];

export default function Wallet() {
  const {
    currentUser,
    currentUserLedger,
    walletSummary,
    bookings,
    offers,
    addToast,
  } = useSkillSwap();

  const [typeFilter, setTypeFilter] = useState('all');

  const filteredEntries = useMemo(() => {
    if (typeFilter === 'all') return currentUserLedger;
    return currentUserLedger.filter((entry) => entry.type === typeFilter);
  }, [currentUserLedger, typeFilter]);

  const handleExportCsv = () => {
    if (currentUserLedger.length === 0) {
      addToast('No ledger entries to export yet.', 'info');
      return;
    }

    const csv = buildLedgerCsv(currentUser, currentUserLedger, bookings, offers);
    downloadCsvFile(`swapyourskill-ledger-${currentUser.id}.csv`, csv);
    addToast('Ledger exported as CSV.', 'success');
  };

  return (
    <div className="space-y-6">
      <WalletCard user={currentUser} summary={walletSummary} />

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Transaction Ledger
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Every credit spent, refunded, or earned is permanently recorded.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900">
              {FILTER_TYPES.map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setTypeFilter(type)}
                  className={`rounded-lg px-3 py-1 text-xs font-semibold capitalize transition ${
                    typeFilter === type
                      ? 'bg-brand-600 text-white'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                  }`}
                >
                  {type}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </button>
          </div>
        </div>

        <LedgerTable entries={filteredEntries} bookings={bookings} offers={offers} />
      </section>
    </div>
  );
}
