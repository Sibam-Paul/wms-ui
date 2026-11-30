import { useQuery } from '@tanstack/react-query';
import { Activity, BatteryCharging, Clock, Cpu, RefreshCw } from 'lucide-react';
import { api } from '../lib/api';
import type { ShuttleStatus } from '../types/api';

const STATUS_BADGE: Record<ShuttleStatus['status'], string> = {
  IDLE: 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100 border-slate-500 dark:border-slate-500',
  ACTIVE:
    'bg-green-100 dark:bg-green-950 text-green-900 dark:text-green-200 border-green-700 dark:border-green-500',
  CHARGING:
    'bg-amber-100 dark:bg-amber-950 text-amber-900 dark:text-amber-200 border-amber-700 dark:border-amber-500',
  MAINTENANCE:
    'bg-red-100 dark:bg-red-950 text-red-900 dark:text-red-200 border-red-600 dark:border-red-500',
};

function batteryBarColor(pct: number): string {
  if (pct >= 60) return 'bg-green-600 dark:bg-green-500';
  if (pct >= 25) return 'bg-amber-600 dark:bg-amber-500';
  return 'bg-red-600 dark:bg-red-500';
}

export function ShuttlePage() {
  const shuttleQuery = useQuery({
    queryKey: ['shuttle-status'],
    queryFn: api.getShuttleStatus,
    refetchInterval: 5000,
    refetchIntervalInBackground: false,
  });

  return (
    <div className="space-y-5 max-w-3xl">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-zinc-950 dark:text-zinc-50 tracking-tight">
            Shuttle Status
          </h1>
          <p className="font-mono text-xs text-zinc-600 dark:text-zinc-400 mt-0.5">
            Bay A1 transfer unit · 5s telemetry poll
          </p>
        </div>

        <button
          type="button"
          onClick={() => shuttleQuery.refetch()}
          className="inline-flex items-center justify-center gap-1.5 self-start sm:self-auto min-h-[44px] sm:min-h-[38px] px-3.5 py-2 text-sm font-medium text-zinc-900 dark:text-zinc-100 bg-white dark:bg-zinc-900 border border-zinc-500 dark:border-zinc-500 rounded-md hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
        >
          <RefreshCw className={`w-4 h-4 ${shuttleQuery.isFetching ? 'animate-spin' : ''}`} aria-hidden="true" />
          Refresh
        </button>
      </div>

      {shuttleQuery.isLoading && (
        <div className="bg-white dark:bg-zinc-900 rounded-lg border border-zinc-300 dark:border-zinc-700 p-8 text-center font-mono text-sm text-zinc-600 dark:text-zinc-400">
          Loading shuttle telemetry...
        </div>
      )}

      {shuttleQuery.isError && (
        <div
          role="alert"
          className="bg-red-50 dark:bg-red-950/70 border border-red-600 dark:border-red-500 rounded-lg p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-sm text-red-900 dark:text-red-200"
        >
          <span>Failed to load shuttle telemetry. Check API availability and retry.</span>
          <button
            type="button"
            onClick={() => shuttleQuery.refetch()}
            className="self-start sm:self-auto min-h-[44px] sm:min-h-[36px] px-3 py-1.5 rounded-md border border-red-700 dark:border-red-400 font-semibold hover:bg-red-100 dark:hover:bg-red-900/60 transition-colors"
          >
            Retry
          </button>
        </div>
      )}

      {shuttleQuery.data && (
        <div className="bg-white dark:bg-zinc-900 rounded-lg border border-zinc-300 dark:border-zinc-700 overflow-hidden">
          <div className="p-5 sm:p-6 border-b border-zinc-200 dark:border-zinc-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-md bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950 flex items-center justify-center shrink-0">
                <Cpu className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
                  Shuttle Identifier
                </p>
                <h2
                  data-testid="shuttle-identifier"
                  className="text-xl sm:text-2xl font-bold text-zinc-950 dark:text-zinc-50 font-mono tabular-nums"
                >
                  {shuttleQuery.data.identifier}
                </h2>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-zinc-600 dark:text-zinc-400" aria-hidden="true" />
              <span
                data-testid="shuttle-status"
                className={`inline-flex items-center px-2.5 py-1 rounded font-mono text-xs font-bold uppercase tracking-wider border ${
                  STATUS_BADGE[shuttleQuery.data.status]
                }`}
              >
                {shuttleQuery.data.status}
              </span>
            </div>
          </div>

          <div className="p-5 sm:p-6 space-y-5">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="inline-flex items-center gap-2 text-sm font-medium text-zinc-800 dark:text-zinc-200">
                  <BatteryCharging className="w-4 h-4 text-zinc-600 dark:text-zinc-400" aria-hidden="true" />
                  Battery Charge
                </span>
                <span
                  data-testid="shuttle-battery"
                  className="font-mono text-lg font-bold text-zinc-950 dark:text-zinc-50 tabular-nums"
                >
                  {shuttleQuery.data.battery_percentage}%
                </span>
              </div>

              <div
                className="w-full h-3.5 bg-zinc-200 dark:bg-zinc-800 rounded overflow-hidden border border-zinc-400 dark:border-zinc-600"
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

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-2 border-t border-zinc-200 dark:border-zinc-800 text-sm">
              <div className="bg-zinc-50 dark:bg-zinc-950 rounded-md p-4 border border-zinc-300 dark:border-zinc-700">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
                  Home Transfer Bay
                </p>
                <p className="font-mono font-semibold text-zinc-950 dark:text-zinc-50 mt-1">
                  A1 · Entry / Exit Point
                </p>
              </div>

              <div className="bg-zinc-50 dark:bg-zinc-950 rounded-md p-4 border border-zinc-300 dark:border-zinc-700">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-400 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                  Last Updated
                </p>
                <p className="font-mono tabular-nums font-semibold text-zinc-950 dark:text-zinc-50 mt-1">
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
