import { BarChart3, Coins, PieChart as PieIcon } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import EmptyState from './EmptyState';

export default function AnalyticsCharts({ analytics, darkMode, onNavigateTab }) {
  const {
    bookingStatusData,
    categoryPopularityData,
    creditsByMemberData = [],
    activeCount,
    completedCount,
    cancelledCount,
  } = analytics;
  const totalBookings = activeCount + completedCount + cancelledCount;

  const axisColor = darkMode ? '#94a3b8' : '#64748b';
  const gridColor = darkMode ? '#1e293b' : '#f1f5f9';
  const tooltipStyle = {
    backgroundColor: darkMode ? '#0f172a' : '#ffffff',
    borderColor: darkMode ? '#334155' : '#e2e8f0',
    borderRadius: '12px',
    fontSize: '12px',
    color: darkMode ? '#f8fafc' : '#0f172a',
  };

  return (
    <div className="grid gap-5 lg:grid-cols-12">
      {/* 1. Completed & Active Sessions Chart */}
      <div className="rounded-2xl border border-slate-200/80 bg-white/80 p-5 shadow-sm backdrop-blur-md dark:border-slate-800/80 dark:bg-slate-900/75 lg:col-span-4">
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h4 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
              <PieIcon className="h-4 w-4 text-brand-500" />
              Completed &amp; Active Sessions
            </h4>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Booking lifecycle distribution
            </p>
          </div>
          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
            {totalBookings} total
          </span>
        </div>

        {totalBookings === 0 ? (
          <EmptyState
            icon={PieIcon}
            title="No session data yet"
            description="Book a session in the Marketplace to visualize active and completed sessions."
            actionLabel="Book First Session"
            onAction={() => onNavigateTab('marketplace')}
          />
        ) : (
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <PieChart>
                <Pie
                  data={bookingStatusData.filter((d) => d.count > 0)}
                  dataKey="count"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={48}
                  outerRadius={78}
                  paddingAngle={4}
                >
                  {bookingStatusData
                    .filter((d) => d.count > 0)
                    .map((entry) => (
                      <Cell key={entry.name} fill={entry.fill} />
                    ))}
                </Pie>
                <Tooltip contentStyle={tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* 2. Credits Chart (Member Balances, Earned & Spent) */}
      <div className="rounded-2xl border border-slate-200/80 bg-white/80 p-5 shadow-sm backdrop-blur-md dark:border-slate-800/80 dark:bg-slate-900/75 lg:col-span-4">
        <div className="mb-3">
          <h4 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
            <Coins className="h-4 w-4 text-amber-500" />
            Credits Distribution
          </h4>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Balance, earned, and spent credits by member
          </p>
        </div>

        <div className="h-60 w-full">
          <ResponsiveContainer width="100%" height="100%" minWidth={0}>
            <BarChart
              data={creditsByMemberData}
              margin={{ top: 8, right: 6, left: -20, bottom: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
              <XAxis
                dataKey="member"
                tick={{ fill: axisColor, fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fill: axisColor, fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip contentStyle={tooltipStyle} />
              <Legend wrapperStyle={{ fontSize: '11px' }} />
              <Bar dataKey="balance" name="Balance" fill="#6366f1" radius={[4, 4, 0, 0]} />
              <Bar dataKey="earned" name="Earned" fill="#10b981" radius={[4, 4, 0, 0]} />
              <Bar dataKey="spent" name="Spent" fill="#f43f5e" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* 3. Category Popularity Chart */}
      <div className="rounded-2xl border border-slate-200/80 bg-white/80 p-5 shadow-sm backdrop-blur-md dark:border-slate-800/80 dark:bg-slate-900/75 lg:col-span-4">
        <div className="mb-3">
          <h4 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
            <BarChart3 className="h-4 w-4 text-brand-500" />
            Category Popularity
          </h4>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Offers vs student bookings by category
          </p>
        </div>

        <div className="h-60 w-full">
          <ResponsiveContainer width="100%" height="100%" minWidth={0}>
            <BarChart
              data={categoryPopularityData}
              margin={{ top: 8, right: 6, left: -20, bottom: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
              <XAxis
                dataKey="category"
                tick={{ fill: axisColor, fontSize: 10 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fill: axisColor, fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip contentStyle={tooltipStyle} />
              <Legend wrapperStyle={{ fontSize: '11px' }} />
              <Bar dataKey="offers" name="Offers" fill="#6366f1" radius={[4, 4, 0, 0]} />
              <Bar dataKey="bookings" name="Bookings" fill="#10b981" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
