import { useQuery } from '@tanstack/react-query';
import { Activity, BatteryCharging, Clock, Cpu, RefreshCw } from 'lucide-react';
import { api } from '../lib/api';
import type { ShuttleStatus } from '../types/api';

const STATUS_BADGE: Record<ShuttleStatus['status'], string> = {
  IDLE: 'bg-sky-100 text-sky-800 border-sky-200',
  ACTIVE: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  CHARGING: 'bg-amber-100 text-amber-800 border-amber-200',
  MAINTENANCE: 'bg-red-100 text-red-800 border-red-200',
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
          <h1 className="text-2xl font-bold text-slate-900">Shuttle Status</h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Live database-backed telemetry for the warehouse transfer shuttle operating from bay A1.
          </p>
        </div>

        <button
          type="button"
          onClick={() => shuttleQuery.refetch()}
          className="inline-flex items-center gap-1.5 self-start sm:self-auto px-3 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
        >
          <RefreshCw className={`w-4 h-4 ${shuttleQuery.isFetching ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {shuttleQuery.isLoading && (
        <div className="bg-white rounded-xl border border-slate-200 p-10 text-center text-slate-500">
          Loading shuttle telemetry...
        </div>
      )}

      {shuttleQuery.isError && (
        <div
          role="alert"
          className="bg-red-50 border border-red-200 rounded-xl p-4 text-sm text-red-700"
        >
          Failed to load shuttle status. Please refresh or check API availability.
        </div>
      )}

      {shuttleQuery.data && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="p-6 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                <Cpu className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Shuttle Identifier
                </p>
                <h2
                  data-testid="shuttle-identifier"
                  className="text-2xl font-bold text-slate-900 font-mono"
                >
                  {shuttleQuery.data.identifier}
                </h2>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-slate-400" />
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
                <span className="inline-flex items-center gap-2 text-sm font-medium text-slate-700">
                  <BatteryCharging className="w-4 h-4 text-slate-500" />
                  Battery Charge
                </span>
                <span
                  data-testid="shuttle-battery"
                  className="text-lg font-bold text-slate-900 tabular-nums"
                >
                  {shuttleQuery.data.battery_percentage}%
                </span>
              </div>

              <div
                className="w-full h-3.5 bg-slate-100 rounded-full overflow-hidden border border-slate-200"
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

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100 text-sm">
              <div className="bg-slate-50 rounded-xl p-4 border border-slate-200">
                <p className="text-xs font-semibold uppercase text-slate-500">Home Transfer Bay</p>
                <p className="font-semibold text-slate-900 mt-1">A1 (Entry / Exit Point)</p>
              </div>

              <div className="bg-slate-50 rounded-xl p-4 border border-slate-200">
                <p className="text-xs font-semibold uppercase text-slate-500 flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" />
                  Last Updated
                </p>
                <p className="font-semibold text-slate-900 mt-1">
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