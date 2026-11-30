import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Boxes,
  CheckCircle2,
  Package,
  Percent,
  RefreshCw,
  Search,
} from 'lucide-react';
import { useTheme } from '../context/theme';
import { api } from '../lib/api';

function formatShortDate(isoDate: string, isLive: boolean): string {
  const [year, month, day] = isoDate.split('-').map(Number);
  const d = new Date(Date.UTC(year, month - 1, day));
  const label = d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
  return isLive ? `${label} (Live)` : label;
}

export function AuditorDashboardPage() {
  const { resolved } = useTheme();
  const isDark = resolved === 'dark';
  const [search, setSearch] = useState('');

  const dashboardQuery = useQuery({
    queryKey: ['auditor-dashboard'],
    queryFn: api.getAuditorDashboard,
    refetchInterval: 5000,
    refetchIntervalInBackground: false,
  });

  const chartData = useMemo(() => {
    return (dashboardQuery.data?.history ?? []).map((point) => ({
      ...point,
      dateLabel: formatShortDate(point.date, point.is_live),
    }));
  }, [dashboardQuery.data]);

  const filteredPallets = useMemo(() => {
    const q = search.trim().toLowerCase();
    const pallets = dashboardQuery.data?.active_pallets ?? [];
    if (!q) return pallets;
    return pallets.filter(
      (p) =>
        p.pallet_number.toLowerCase().includes(q) ||
        p.barcode.toLowerCase().includes(q) ||
        p.item_name.toLowerCase().includes(q) ||
        (p.location_code ?? '').toLowerCase().includes(q)
    );
  }, [dashboardQuery.data, search]);

  const summary = dashboardQuery.data?.summary;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">Auditor Dashboard</h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
            Current storage utilization, 7-day occupancy history, active stock inspection, and movement log.
          </p>
        </div>

        <button
          type="button"
          onClick={() => dashboardQuery.refetch()}
          className="inline-flex items-center gap-1.5 self-start sm:self-auto px-3 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer transition-colors"
        >
          <RefreshCw className={`w-4 h-4 ${dashboardQuery.isFetching ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {dashboardQuery.isLoading && (
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-10 text-center text-slate-500 dark:text-slate-400">
          Loading audit metrics...
        </div>
      )}

      {dashboardQuery.isError && (
        <div
          role="alert"
          className="bg-red-50 dark:bg-red-950/70 border border-red-200 dark:border-red-800 rounded-xl p-4 text-sm text-red-700 dark:text-red-300"
        >
          Failed to load auditor dashboard data.
        </div>
      )}

      {summary && dashboardQuery.data && (
        <>
          {/* KPI Summary Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-4 transition-colors duration-200">
              <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-semibold uppercase">
                <span>Occupied Bays</span>
                <Package className="w-4 h-4 text-red-600 dark:text-red-400" />
              </div>
              <p
                data-testid="kpi-occupied"
                className="text-2xl font-bold text-red-700 dark:text-red-400 mt-2 tabular-nums"
              >
                {summary.occupied_count} / {summary.total_storage_slots}
              </p>
            </div>

            <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-4 transition-colors duration-200">
              <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-semibold uppercase">
                <span>Free Capacity</span>
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              </div>
              <p
                data-testid="kpi-free"
                className="text-2xl font-bold text-emerald-700 dark:text-emerald-400 mt-2 tabular-nums"
              >
                {summary.free_count} / {summary.total_storage_slots}
              </p>
            </div>

            <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-4 transition-colors duration-200">
              <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-semibold uppercase">
                <span>Utilization</span>
                <Percent className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              </div>
              <p
                data-testid="kpi-rate"
                className="text-2xl font-bold text-slate-900 dark:text-slate-100 mt-2 tabular-nums"
              >
                {summary.occupancy_rate}%
              </p>
            </div>

            <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-4 transition-colors duration-200">
              <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-semibold uppercase">
                <span>Total Units</span>
                <Boxes className="w-4 h-4 text-slate-600 dark:text-slate-400" />
              </div>
              <p
                data-testid="kpi-units"
                className="text-2xl font-bold text-slate-900 dark:text-slate-100 mt-2 tabular-nums"
              >
                {summary.total_units.toLocaleString()}
              </p>
            </div>
          </div>

          {/* 7-Day Occupancy vs Free Capacity Chart */}
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 space-y-4 transition-colors duration-200">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                7-Day Storage Occupancy &amp; Free Capacity
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                {dashboardQuery.data.history_definition}
              </p>
            </div>

            <div className="w-full h-72" data-testid="auditor-chart">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 8, right: 12, left: -12, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#334155' : '#e2e8f0'} />
                  <XAxis
                    dataKey="dateLabel"
                    tick={{ fontSize: 12, fill: isDark ? '#94a3b8' : '#475569' }}
                    axisLine={{ stroke: isDark ? '#475569' : '#cbd5e1' }}
                    tickLine={{ stroke: isDark ? '#475569' : '#cbd5e1' }}
                  />
                  <YAxis
                    domain={[0, 24]}
                    ticks={[0, 6, 12, 18, 24]}
                    tick={{ fontSize: 12, fill: isDark ? '#94a3b8' : '#475569' }}
                    axisLine={{ stroke: isDark ? '#475569' : '#cbd5e1' }}
                    tickLine={{ stroke: isDark ? '#475569' : '#cbd5e1' }}
                  />
                  <Tooltip
                    cursor={{ fill: isDark ? 'rgba(148, 163, 184, 0.12)' : 'rgba(15, 23, 42, 0.05)' }}
                    contentStyle={{
                      backgroundColor: isDark ? '#0f172a' : '#ffffff',
                      borderColor: isDark ? '#334155' : '#e2e8f0',
                      borderRadius: '0.75rem',
                      color: isDark ? '#f1f5f9' : '#0f172a',
                    }}
                    labelStyle={{ color: isDark ? '#f8fafc' : '#0f172a', fontWeight: 600 }}
                  />
                  <Legend wrapperStyle={{ color: isDark ? '#cbd5e1' : '#334155' }} />
                  <Bar
                    dataKey="occupied"
                    stackId="capacity"
                    name="Occupied Bays"
                    fill={isDark ? '#f87171' : '#ef4444'}
                    radius={[0, 0, 0, 0]}
                  />
                  <Bar
                    dataKey="free"
                    stackId="capacity"
                    name="Free Bays"
                    fill={isDark ? '#34d399' : '#10b981'}
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Active Inventory Table */}
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden transition-colors duration-200">
            <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  Active Pallets in Stock
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Showing {filteredPallets.length} of {dashboardQuery.data.active_pallets.length}{' '}
                  stored pallets
                </p>
              </div>

              <div className="relative w-full sm:w-64">
                <Search className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  placeholder="Filter bay, pallet, item..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 pl-9 pr-3 py-1.5 text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:focus:ring-indigo-400 transition-colors"
                />
              </div>
            </div>

            <div className="overflow-x-auto">
              <table
                data-testid="auditor-pallets-table"
                className="w-full text-left text-sm border-collapse"
              >
                <thead className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-xs uppercase text-slate-500 dark:text-slate-400">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Bay</th>
                    <th className="px-4 py-3 font-semibold">Pallet #</th>
                    <th className="px-4 py-3 font-semibold">Item / Product</th>
                    <th className="px-4 py-3 font-semibold">Barcode</th>
                    <th className="px-4 py-3 font-semibold text-right">Qty</th>
                    <th className="px-4 py-3 font-semibold">Loaded By</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredPallets.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-8 text-center text-slate-500 dark:text-slate-400">
                        No matching pallets currently in stock.
                      </td>
                    </tr>
                  ) : (
                    filteredPallets.map((pallet) => (
                      <tr key={pallet.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                        <td className="px-4 py-3 font-bold text-red-700 dark:text-red-400">
                          {pallet.location_code}
                        </td>
                        <td className="px-4 py-3 font-mono font-medium text-slate-900 dark:text-slate-100">
                          {pallet.pallet_number}
                        </td>
                        <td className="px-4 py-3 text-slate-800 dark:text-slate-200">{pallet.item_name}</td>
                        <td className="px-4 py-3 font-mono text-xs text-slate-600 dark:text-slate-400">
                          {pallet.barcode}
                        </td>
                        <td className="px-4 py-3 text-right font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                          {pallet.quantity}
                        </td>
                        <td className="px-4 py-3 text-slate-600 dark:text-slate-400">
                          {pallet.loaded_by_username || 'System'}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Recent Movement Audit Log */}
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden transition-colors duration-200">
            <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800">
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Recent Shuttle Movements
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Latest 20 load and unload transfers via A1
              </p>
            </div>

            <div className="overflow-x-auto">
              <table
                data-testid="auditor-movements-table"
                className="w-full text-left text-sm border-collapse"
              >
                <thead className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-xs uppercase text-slate-500 dark:text-slate-400">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Action</th>
                    <th className="px-4 py-3 font-semibold">Route</th>
                    <th className="px-4 py-3 font-semibold">Pallet #</th>
                    <th className="px-4 py-3 font-semibold">Item</th>
                    <th className="px-4 py-3 font-semibold">Operator</th>
                    <th className="px-4 py-3 font-semibold">Timestamp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {dashboardQuery.data.recent_movements.map((mv) => (
                    <tr key={mv.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-semibold ${
                            mv.action === 'LOAD'
                              ? 'bg-indigo-100 dark:bg-indigo-950/80 text-indigo-800 dark:text-indigo-300'
                              : 'bg-amber-100 dark:bg-amber-950/80 text-amber-800 dark:text-amber-300'
                          }`}
                        >
                          {mv.action === 'LOAD' ? (
                            <ArrowDownLeft className="w-3.5 h-3.5" />
                          ) : (
                            <ArrowUpRight className="w-3.5 h-3.5" />
                          )}
                          {mv.action}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs font-semibold text-slate-800 dark:text-slate-200">
                        {mv.from_location} → {mv.to_location}
                      </td>
                      <td className="px-4 py-3 font-mono text-slate-900 dark:text-slate-100">
                        {mv.pallet_number}
                      </td>
                      <td className="px-4 py-3 text-slate-700 dark:text-slate-300">{mv.item_name}</td>
                      <td className="px-4 py-3 text-slate-600 dark:text-slate-400">
                        {mv.performed_by_username || 'System'}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
                        {new Date(mv.created_at).toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}