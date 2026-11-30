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
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-zinc-950 dark:text-zinc-50 tracking-tight">
            Auditor Dashboard
          </h1>
          <p className="font-mono text-xs text-zinc-600 dark:text-zinc-400 mt-0.5">
            Capacity utilization, 7-day history, active pallets, and A1 transfer log
          </p>
        </div>

        <button
          type="button"
          onClick={() => dashboardQuery.refetch()}
          className="inline-flex items-center justify-center gap-1.5 self-start sm:self-auto min-h-[44px] sm:min-h-[38px] px-3.5 py-2 text-sm font-medium text-zinc-900 dark:text-zinc-100 bg-white dark:bg-zinc-900 border border-zinc-500 dark:border-zinc-500 rounded-md hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
        >
          <RefreshCw className={`w-4 h-4 ${dashboardQuery.isFetching ? 'animate-spin' : ''}`} aria-hidden="true" />
          Refresh
        </button>
      </div>

      {dashboardQuery.isLoading && (
        <div className="bg-white dark:bg-zinc-900 rounded-lg border border-zinc-300 dark:border-zinc-700 p-8 text-center font-mono text-sm text-zinc-600 dark:text-zinc-400">
          Loading audit telemetry...
        </div>
      )}

      {dashboardQuery.isError && (
        <div
          role="alert"
          className="bg-red-50 dark:bg-red-950/70 border border-red-600 dark:border-red-500 rounded-lg p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-sm text-red-900 dark:text-red-200"
        >
          <span>Failed to load auditor dashboard metrics. Check API status and retry.</span>
          <button
            type="button"
            onClick={() => dashboardQuery.refetch()}
            className="self-start sm:self-auto min-h-[44px] sm:min-h-[36px] px-3 py-1.5 rounded-md border border-red-700 dark:border-red-400 font-semibold hover:bg-red-100 dark:hover:bg-red-900/60 transition-colors"
          >
            Retry
          </button>
        </div>
      )}

      {summary && dashboardQuery.data && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <div className="bg-white dark:bg-zinc-900 rounded-lg border border-zinc-300 dark:border-zinc-700 p-4">
              <div className="flex items-center justify-between text-zinc-600 dark:text-zinc-400 text-[11px] font-semibold uppercase tracking-wider">
                <span>Occupied Bays</span>
                <Package className="w-4 h-4 text-red-700 dark:text-red-400" aria-hidden="true" />
              </div>
              <p
                data-testid="kpi-occupied"
                className="font-mono text-xl sm:text-2xl font-bold text-red-800 dark:text-red-300 mt-2 tabular-nums"
              >
                {summary.occupied_count} / {summary.total_storage_slots}
              </p>
            </div>

            <div className="bg-white dark:bg-zinc-900 rounded-lg border border-zinc-300 dark:border-zinc-700 p-4">
              <div className="flex items-center justify-between text-zinc-600 dark:text-zinc-400 text-[11px] font-semibold uppercase tracking-wider">
                <span>Free Capacity</span>
                <CheckCircle2 className="w-4 h-4 text-green-700 dark:text-green-400" aria-hidden="true" />
              </div>
              <p
                data-testid="kpi-free"
                className="font-mono text-xl sm:text-2xl font-bold text-green-800 dark:text-green-300 mt-2 tabular-nums"
              >
                {summary.free_count} / {summary.total_storage_slots}
              </p>
            </div>

            <div className="bg-white dark:bg-zinc-900 rounded-lg border border-zinc-300 dark:border-zinc-700 p-4">
              <div className="flex items-center justify-between text-zinc-600 dark:text-zinc-400 text-[11px] font-semibold uppercase tracking-wider">
                <span>Utilization</span>
                <Percent className="w-4 h-4 text-amber-700 dark:text-amber-400" aria-hidden="true" />
              </div>
              <p
                data-testid="kpi-rate"
                className="font-mono text-xl sm:text-2xl font-bold text-zinc-950 dark:text-zinc-50 mt-2 tabular-nums"
              >
                {summary.occupancy_rate}%
              </p>
            </div>

            <div className="bg-white dark:bg-zinc-900 rounded-lg border border-zinc-300 dark:border-zinc-700 p-4">
              <div className="flex items-center justify-between text-zinc-600 dark:text-zinc-400 text-[11px] font-semibold uppercase tracking-wider">
                <span>Total Units</span>
                <Boxes className="w-4 h-4 text-zinc-700 dark:text-zinc-300" aria-hidden="true" />
              </div>
              <p
                data-testid="kpi-units"
                className="font-mono text-xl sm:text-2xl font-bold text-zinc-950 dark:text-zinc-50 mt-2 tabular-nums"
              >
                {summary.total_units.toLocaleString()}
              </p>
            </div>
          </div>

          <div className="bg-white dark:bg-zinc-900 rounded-lg border border-zinc-300 dark:border-zinc-700 p-4 sm:p-5 space-y-4">
            <div>
              <h2 className="text-base font-bold text-zinc-950 dark:text-zinc-50 tracking-tight">
                7-Day Storage Occupancy &amp; Free Capacity
              </h2>
              <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-1">
                {dashboardQuery.data.history_definition}
              </p>
            </div>

            <div className="w-full h-72" data-testid="auditor-chart">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 8, right: 12, left: -12, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#3f3f46' : '#d4d4d8'} />
                  <XAxis
                    dataKey="dateLabel"
                    tick={{ fontSize: 11, fill: isDark ? '#a1a1aa' : '#52525b' }}
                    axisLine={{ stroke: isDark ? '#52525b' : '#a1a1aa' }}
                    tickLine={{ stroke: isDark ? '#52525b' : '#a1a1aa' }}
                  />
                  <YAxis
                    domain={[0, 24]}
                    ticks={[0, 6, 12, 18, 24]}
                    tick={{ fontSize: 11, fill: isDark ? '#a1a1aa' : '#52525b' }}
                    axisLine={{ stroke: isDark ? '#52525b' : '#a1a1aa' }}
                    tickLine={{ stroke: isDark ? '#52525b' : '#a1a1aa' }}
                  />
                  <Tooltip
                    cursor={{ fill: isDark ? 'rgba(161, 161, 170, 0.12)' : 'rgba(24, 24, 27, 0.05)' }}
                    contentStyle={{
                      backgroundColor: isDark ? '#18181b' : '#ffffff',
                      borderColor: isDark ? '#52525b' : '#71717a',
                      borderRadius: '0.375rem',
                      color: isDark ? '#fafafa' : '#09090b',
                    }}
                    labelStyle={{ color: isDark ? '#fafafa' : '#09090b', fontWeight: 700 }}
                  />
                  <Legend wrapperStyle={{ color: isDark ? '#e4e4e7' : '#27272a', fontSize: '12px' }} />
                  <Bar
                    dataKey="occupied"
                    stackId="capacity"
                    name="Occupied Bays"
                    fill={isDark ? '#ef4444' : '#dc2626'}
                    radius={[0, 0, 0, 0]}
                  />
                  <Bar
                    dataKey="free"
                    stackId="capacity"
                    name="Free Bays"
                    fill={isDark ? '#22c55e' : '#15803d'}
                    radius={[2, 2, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-white dark:bg-zinc-900 rounded-lg border border-zinc-300 dark:border-zinc-700 overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-zinc-200 dark:border-zinc-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-zinc-950 dark:text-zinc-50 tracking-tight">
                  Active Pallets in Stock
                </h2>
                <p className="font-mono text-xs text-zinc-600 dark:text-zinc-400 mt-0.5 tabular-nums">
                  {filteredPallets.length} / {dashboardQuery.data.active_pallets.length} pallets shown
                </p>
              </div>

              <div className="relative w-full sm:w-64">
                <label htmlFor="pallet-search" className="sr-only">
                  Filter active pallets by bay, pallet number, or item
                </label>
                <Search
                  className="w-4 h-4 text-zinc-500 dark:text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="pallet-search"
                  type="search"
                  placeholder="Filter bay, pallet, item..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full min-h-[44px] sm:min-h-[38px] rounded-md border border-zinc-500 dark:border-zinc-500 bg-white dark:bg-zinc-950 pl-9 pr-3 py-1.5 text-sm text-zinc-950 dark:text-zinc-50 placeholder-zinc-500 dark:placeholder-zinc-400"
                />
              </div>
            </div>

            <div className="overflow-x-auto">
              <table
                data-testid="auditor-pallets-table"
                className="w-full text-left text-sm border-collapse"
              >
                <thead className="bg-zinc-100 dark:bg-zinc-800/80 border-b border-zinc-300 dark:border-zinc-700 text-[11px] uppercase tracking-wider text-zinc-700 dark:text-zinc-300">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Bay</th>
                    <th className="px-4 py-3 font-semibold">Pallet #</th>
                    <th className="px-4 py-3 font-semibold">Item / Product</th>
                    <th className="px-4 py-3 font-semibold">Barcode</th>
                    <th className="px-4 py-3 font-semibold text-right">Qty</th>
                    <th className="px-4 py-3 font-semibold">Loaded By</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                  {filteredPallets.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-8 text-center text-zinc-600 dark:text-zinc-400">
                        {search.trim()
                          ? 'No active pallets match the current filter.'
                          : 'No active pallets currently stored in bays.'}
                      </td>
                    </tr>
                  ) : (
                    filteredPallets.map((pallet) => (
                      <tr key={pallet.id} className="hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-colors">
                        <td className="px-4 py-3 font-mono tabular-nums font-bold text-red-800 dark:text-red-300">
                          {pallet.location_code}
                        </td>
                        <td className="px-4 py-3 font-mono tabular-nums font-semibold text-zinc-950 dark:text-zinc-50">
                          {pallet.pallet_number}
                        </td>
                        <td className="px-4 py-3 text-zinc-900 dark:text-zinc-100">{pallet.item_name}</td>
                        <td className="px-4 py-3 font-mono tabular-nums text-xs text-zinc-700 dark:text-zinc-300">
                          {pallet.barcode}
                        </td>
                        <td className="px-4 py-3 text-right font-mono font-semibold tabular-nums text-zinc-950 dark:text-zinc-50">
                          {pallet.quantity}
                        </td>
                        <td className="px-4 py-3 font-mono text-xs text-zinc-700 dark:text-zinc-300">
                          {pallet.loaded_by_username || 'System'}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="bg-white dark:bg-zinc-900 rounded-lg border border-zinc-300 dark:border-zinc-700 overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-zinc-200 dark:border-zinc-800">
              <h2 className="text-base font-bold text-zinc-950 dark:text-zinc-50 tracking-tight">
                Recent Shuttle Movements
              </h2>
              <p className="font-mono text-xs text-zinc-600 dark:text-zinc-400 mt-0.5">
                Latest 20 A1 load and unload transfers
              </p>
            </div>

            <div className="overflow-x-auto">
              <table
                data-testid="auditor-movements-table"
                className="w-full text-left text-sm border-collapse"
              >
                <thead className="bg-zinc-100 dark:bg-zinc-800/80 border-b border-zinc-300 dark:border-zinc-700 text-[11px] uppercase tracking-wider text-zinc-700 dark:text-zinc-300">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Action</th>
                    <th className="px-4 py-3 font-semibold">Route</th>
                    <th className="px-4 py-3 font-semibold">Pallet #</th>
                    <th className="px-4 py-3 font-semibold">Item</th>
                    <th className="px-4 py-3 font-semibold">Operator</th>
                    <th className="px-4 py-3 font-semibold">Timestamp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                  {dashboardQuery.data.recent_movements.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-8 text-center text-zinc-600 dark:text-zinc-400">
                        No shuttle movements recorded yet.
                      </td>
                    </tr>
                  ) : (
                    dashboardQuery.data.recent_movements.map((mv) => (
                      <tr key={mv.id} className="hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-colors">
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded font-mono text-[11px] font-bold uppercase tracking-wider border ${
                              mv.action === 'LOAD'
                                ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100 border-slate-500'
                                : 'bg-amber-100 dark:bg-amber-950 text-amber-900 dark:text-amber-200 border-amber-600'
                            }`}
                          >
                            {mv.action === 'LOAD' ? (
                              <ArrowDownLeft className="w-3.5 h-3.5" aria-hidden="true" />
                            ) : (
                              <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                            )}
                            {mv.action}
                          </span>
                        </td>
                        <td className="px-4 py-3 font-mono tabular-nums text-xs font-semibold text-zinc-900 dark:text-zinc-100 whitespace-nowrap">
                          {mv.from_location} → {mv.to_location}
                        </td>
                        <td className="px-4 py-3 font-mono tabular-nums text-zinc-950 dark:text-zinc-50">
                          {mv.pallet_number}
                        </td>
                        <td className="px-4 py-3 text-zinc-800 dark:text-zinc-200">{mv.item_name}</td>
                        <td className="px-4 py-3 font-mono text-xs text-zinc-700 dark:text-zinc-300">
                          {mv.performed_by_username || 'System'}
                        </td>
                        <td className="px-4 py-3 font-mono tabular-nums text-xs text-zinc-600 dark:text-zinc-400 whitespace-nowrap">
                          {new Date(mv.created_at).toLocaleString()}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
