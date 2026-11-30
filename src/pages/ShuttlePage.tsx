import { useQuery } from '@tanstack/react-query';
import { Activity, BatteryCharging, Clock, Cpu, RefreshCw } from 'lucide-react';
import { api } from '../lib/api';
import type { ShuttleStatus } from '../types/api';

const STATUS_BADGE: Record<ShuttleStatus['status'], string> = {
  IDLE: 'bg-sky-100 dark:bg-sky-950/80 text-sky-800 dark:text-sky-300 border-sky-200 dark:border-sky-800',
  ACTIVE:
    'bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
  CHARGING:
    'bg-amber-100 dark:bg-amber-950/80 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800',
  MAINTENANCE:
    'bg-red-100 dark:bg-red-950/80 text-red-800 dark:text-red-300 border-red-200 dark:border-red-800',
};

function batteryBarColor(pct: number): string {
  if (pct >= 60) return 'bg-emerald-500';
  if (pct >= 25) return 'bg-amber-500';
  return 'bg-red-500';
}

export function ShuttlePage() {
  const shuttleQuery = useQuery({
    queryKey: ['shuttle-status'],
    queryFn: api.getShuttleStatus,
    refetchInterval: 5000,
    refetchIntervalInBackground: false,
  });

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">Shuttle Status</h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
            Live database-backed telemetry for the warehouse transfer shuttle operating from bay A1.
          </p>
        </div>

        <button
          type="button"
          onClick={() => shuttleQuery.refetch()}
          className="inline-flex items-center gap-1.5 self-start sm:self-auto px-3 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer transition-colors"
        >
          <RefreshCw className={`w-4 h-4 ${shuttleQuery.isFetching ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {shuttleQuery.isLoading && (
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-10 text-center text-slate-500 dark:text-slate-400">
          Loading shuttle telemetry...
        </div>
      )}

      {shuttleQuery.isError && (
        <div
          role="alert"
          className="bg-red-50 dark:bg-red-950/70 border border-red-200 dark:border-red-800 rounded-xl p-4 text-sm text-red-700 dark:text-red-300"
        >
          Failed to load shuttle status. Please refresh or check API availability.
        </div>
      )}

      {shuttleQuery.data && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden transition-colors duration-200">
          <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-xl bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                <Cpu className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  Shuttle Identifier
                </p>
                <h2
                  data-testid="shuttle-identifier"
                  className="text-2xl font-bold text-slate-900 dark:text-slate-100 font-mono"
                >
                  {shuttleQuery.data.identifier}
                </h2>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-slate-400 dark:text-slate-500" />
              <span
                data-testid="shuttle-status"
                className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wide border ${
                  STATUS_BADGE[shuttleQuery.data.status]
                }`}
              >
                {shuttleQuery.data.status}
              </span>
            </div>
          </div>

          <div className="p-6 space-y-6">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="inline-flex items-center gap-2 text-sm font-medium text-slate-700 dark:text-slate-300">
                  <BatteryCharging className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                  Battery Charge
                </span>
                <span
                  data-testid="shuttle-battery"
                  className="text-lg font-bold text-slate-900 dark:text-slate-100 tabular-nums"
                >
                  {shuttleQuery.data.battery_percentage}%
                </span>
              </div>

              <div
                className="w-full h-3.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden border border-slate-200 dark:border-slate-700"
                role="progressbar"
                aria-valuenow={shuttleQuery.data.battery_percentage}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Shuttle battery percentage"
              >
                <div
                  className={`h-full transition-all duration-300 ${batteryBarColor(
                    shuttleQuery.data.battery_percentage
                  )}`}
                  style={{ width: `${shuttleQuery.data.battery_percentage}%` }}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100 dark:border-slate-800 text-sm">
              <div className="bg-slate-50 dark:bg-slate-800/60 rounded-xl p-4 border border-slate-200 dark:border-slate-700">
                <p className="text-xs font-semibold uppercase text-slate-500 dark:text-slate-400">
                  Home Transfer Bay
                </p>
                <p className="font-semibold text-slate-900 dark:text-slate-100 mt-1">
                  A1 (Entry / Exit Point)
                </p>
              </div>

              <div className="bg-slate-50 dark:bg-slate-800/60 rounded-xl p-4 border border-slate-200 dark:border-slate-700">
                <p className="text-xs font-semibold uppercase text-slate-500 dark:text-slate-400 flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" />
                  Last Updated
                </p>
                <p className="font-semibold text-slate-900 dark:text-slate-100 mt-1">
                  {new Date(shuttleQuery.data.updated_at).toLocaleString()}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}