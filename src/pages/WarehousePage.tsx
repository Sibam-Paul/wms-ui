import { useMemo, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  ArrowLeftRight,
  CheckCircle2,
  Package,
  Plus,
  RefreshCw,
  Trash2,
  X,
} from 'lucide-react';
import { useAuth } from '../context/auth-context';
import { api, ApiError } from '../lib/api';
import type { StorageLocation } from '../types/api';

const COLS = ['A', 'B', 'C', 'D', 'E'] as const;
const ROWS = [1, 2, 3, 4, 5] as const;

export function WarehousePage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const canOperateStock = user?.role === 'TECHNICIAN' || user?.role === 'ADMIN';

  const [selectedCode, setSelectedCode] = useState<string | null>(null);
  const [loadOpen, setLoadOpen] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  // Load form fields
  const [palletNumber, setPalletNumber] = useState('');
  const [barcode, setBarcode] = useState('');
  const [itemName, setItemName] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [destination, setDestination] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const mapQuery = useQuery({
    queryKey: ['warehouse-map'],
    queryFn: api.getWarehouseMap,
    refetchInterval: 3000,
    refetchIntervalInBackground: false,
  });

  const locationByCode = useMemo(() => {
    const map = new Map<string, StorageLocation>();
    for (const loc of mapQuery.data?.locations ?? []) {
      map.set(loc.code, loc);
    }
    return map;
  }, [mapQuery.data]);

  const freeLocations = useMemo(
    () => (mapQuery.data?.locations ?? []).filter((l) => l.state === 'FREE'),
    [mapQuery.data]
  );

  const selectedLocation = selectedCode ? locationByCode.get(selectedCode) ?? null : null;

  const openLoadModal = (preselectedCode?: string) => {
    setFormError(null);
    setPalletNumber('');
    setBarcode('');
    setItemName('');
    setQuantity('1');
    setDestination(preselectedCode || freeLocations[0]?.code || '');
    setLoadOpen(true);
  };

  const loadMutation = useMutation({
    mutationFn: api.loadPallet,
    onSuccess: async (res) => {
      await queryClient.invalidateQueries({ queryKey: ['warehouse-map'] });
      await queryClient.invalidateQueries({ queryKey: ['auditor-dashboard'] });
      await queryClient.invalidateQueries({ queryKey: ['shuttle-status'] });
      setLoadOpen(false);
      setFeedback({ type: 'success', text: res.detail });
    },
    onError: (err) => {
      const msg = err instanceof ApiError ? err.message : 'Failed to load pallet.';
      setFormError(msg);
    },
  });

  const unloadMutation = useMutation({
    mutationFn: api.unloadPallet,
    onSuccess: async (res) => {
      await queryClient.invalidateQueries({ queryKey: ['warehouse-map'] });
      await queryClient.invalidateQueries({ queryKey: ['auditor-dashboard'] });
      await queryClient.invalidateQueries({ queryKey: ['shuttle-status'] });
      setSelectedCode(null);
      setFeedback({ type: 'success', text: res.detail });
    },
    onError: (err) => {
      const msg = err instanceof ApiError ? err.message : 'Failed to unload pallet.';
      setFeedback({ type: 'error', text: msg });
    },
  });

  const handleLoadSubmit = (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const parsedQty = Number(quantity);
    if (!Number.isInteger(parsedQty) || parsedQty < 1) {
      setFormError('Quantity must be a whole number of at least 1.');
      return;
    }
    if (!destination) {
      setFormError('Please select a free destination storage location.');
      return;
    }

    loadMutation.mutate({
      pallet_number: palletNumber.trim(),
      barcode: barcode.trim(),
      item_name: itemName.trim(),
      quantity: parsedQty,
      destination,
    });
  };

  const summary = mapQuery.data?.summary;

  return (
    <div className="space-y-6">
      {/* Header row */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">Warehouse Floor Map</h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
            5×5 grid (24 storage bays + A1 shuttle transfer point). Auto-syncs every 3 seconds.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => mapQuery.refetch()}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer transition-colors"
          >
            <RefreshCw className={`w-4 h-4 ${mapQuery.isFetching ? 'animate-spin' : ''}`} />
            Refresh
          </button>

          {canOperateStock && (
            <button
              type="button"
              data-testid="open-load-dialog-btn"
              onClick={() => openLoadModal()}
              disabled={freeLocations.length === 0}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-indigo-600 dark:bg-indigo-500 rounded-lg hover:bg-indigo-700 dark:hover:bg-indigo-600 disabled:opacity-50 cursor-pointer transition-colors"
            >
              <Plus className="w-4 h-4" />
              Load Pallet
            </button>
          )}
        </div>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          role={feedback.type === 'error' ? 'alert' : 'status'}
          data-testid="warehouse-feedback"
          className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm ${
            feedback.type === 'success'
              ? 'border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-200'
              : 'border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/70 text-red-800 dark:text-red-200'
          }`}
        >
          <div className="flex items-center gap-2">
            {feedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{feedback.text}</span>
          </div>
          <button
            type="button"
            aria-label="Dismiss message"
            onClick={() => setFeedback(null)}
            className="p-1 rounded hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Legend & Live Counters */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-4 flex flex-col md:flex-row md:items-center md:justify-between gap-4 transition-colors duration-200">
        <div className="flex flex-wrap items-center gap-4 text-sm" aria-label="Map legend">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center justify-center w-6 h-6 rounded bg-emerald-100 dark:bg-emerald-950/80 border border-emerald-500 dark:border-emerald-600 text-emerald-700 dark:text-emerald-300">
              <CheckCircle2 className="w-3.5 h-3.5" />
            </span>
            <span className="font-medium text-slate-700 dark:text-slate-300">Free Storage</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center justify-center w-6 h-6 rounded bg-red-100 dark:bg-red-950/80 border border-red-500 dark:border-red-600 text-red-700 dark:text-red-300">
              <Package className="w-3.5 h-3.5" />
            </span>
            <span className="font-medium text-slate-700 dark:text-slate-300">Occupied Storage</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center justify-center w-6 h-6 rounded bg-sky-100 dark:bg-sky-950/80 border-2 border-dashed border-sky-500 dark:border-sky-600 text-sky-700 dark:text-sky-300">
              <ArrowLeftRight className="w-3.5 h-3.5" />
            </span>
            <span className="font-medium text-slate-700 dark:text-slate-300">Transfer Point (A1)</span>
          </div>
        </div>

        {summary && (
          <div className="flex items-center gap-4 text-sm font-medium">
            <span className="text-red-700 dark:text-red-400" data-testid="map-occupied-count">
              Occupied: {summary.occupied_count} / {summary.total_storage_slots}
            </span>
            <span className="text-emerald-700 dark:text-emerald-400" data-testid="map-free-count">
              Free: {summary.free_count} / {summary.total_storage_slots}
            </span>
          </div>
        )}
      </div>

      {/* Loading / Error states */}
      {mapQuery.isLoading && (
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-10 text-center text-slate-500 dark:text-slate-400">
          Loading warehouse floor state...
        </div>
      )}

      {mapQuery.isError && (
        <div
          role="alert"
          className="bg-red-50 dark:bg-red-950/70 border border-red-200 dark:border-red-800 rounded-xl p-4 text-sm text-red-700 dark:text-red-300"
        >
          Failed to load warehouse map. Please refresh or check API status.
        </div>
      )}

      {/* 5x5 Warehouse Grid */}
      {mapQuery.data && (
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-2 sm:p-5 transition-colors duration-200">
          <div className="grid grid-cols-[16px_repeat(5,minmax(0,1fr))] sm:grid-cols-[36px_repeat(5,minmax(0,1fr))] gap-1.5 sm:gap-3">
            {/* Top-left corner + Column headers A-E */}
            <div />
            {COLS.map((col) => (
              <div
                key={col}
                className="text-center text-xs sm:text-sm font-bold text-slate-500 dark:text-slate-400 pb-0.5 sm:pb-1"
              >
                {col}
              </div>
            ))}

            {/* Rows 1-5 */}
            {ROWS.map((row) => (
              <div key={row} className="contents">
                <div className="flex items-center justify-center text-xs sm:text-sm font-bold text-slate-500 dark:text-slate-400">
                  {row}
                </div>

                {COLS.map((col) => {
                  const code = `${col}${row}`;
                  const loc = locationByCode.get(code);
                  if (!loc) return <div key={code} />;

                  if (loc.state === 'TRANSFER') {
                    return (
                      <div
                        key={code}
                        data-testid={`cell-${code}`}
                        data-state="TRANSFER"
                        aria-label={`Location ${code}: Transfer point`}
                        className="overflow-hidden rounded-lg sm:rounded-xl border-2 border-dashed border-sky-400 dark:border-sky-700 bg-sky-50 dark:bg-sky-950/50 p-1.5 sm:p-3 min-h-[64px] sm:min-h-[104px] flex flex-col justify-between transition-colors"
                      >
                        <div className="flex items-center justify-between gap-0.5">
                          <span className="text-[11px] sm:text-sm font-bold text-sky-900 dark:text-sky-100">
                            {code}
                          </span>
                          <ArrowLeftRight className="w-3 h-3 sm:w-4 sm:h-4 text-sky-600 dark:text-sky-400 shrink-0" />
                        </div>
                        <div className="min-w-0">
                          <span className="inline-block max-w-full truncate text-[9px] sm:text-xs font-semibold uppercase tracking-tight sm:tracking-wide text-sky-800 dark:text-sky-200 bg-sky-200/70 dark:bg-sky-900/80 px-1 sm:px-1.5 py-0.5 rounded leading-none">
                            <span className="sm:hidden">Xfer</span>
                            <span className="hidden sm:inline">Transfer</span>
                          </span>
                          <p className="hidden sm:block text-[11px] text-sky-700 dark:text-sky-300 mt-1 leading-tight">
                            Entry / Exit Bay
                          </p>
                        </div>
                      </div>
                    );
                  }

                  const isOccupied = loc.state === 'OCCUPIED';
                  const isSelected = selectedCode === code;

                  return (
                    <button
                      key={code}
                      type="button"
                      data-testid={`cell-${code}`}
                      data-state={loc.state}
                      aria-label={`Location ${code}: ${
                        isOccupied
                          ? `Occupied by pallet ${loc.pallet?.pallet_number}`
                          : 'Free storage location'
                      }`}
                      onClick={() => {
                        if (isOccupied) {
                          setSelectedCode(code);
                        } else if (canOperateStock) {
                          openLoadModal(code);
                        }
                      }}
                      className={`overflow-hidden text-left rounded-lg sm:rounded-xl border-2 p-1.5 sm:p-3 min-h-[64px] sm:min-h-[104px] flex flex-col justify-between transition-all ${
                        isOccupied
                          ? 'bg-red-50 dark:bg-red-950/45 border-red-400 dark:border-red-700 hover:bg-red-100 dark:hover:bg-red-950/75 cursor-pointer'
                          : `bg-emerald-50 dark:bg-emerald-950/45 border-emerald-400 dark:border-emerald-700 ${
                              canOperateStock
                                ? 'hover:bg-emerald-100 dark:hover:bg-emerald-950/75 cursor-pointer'
                                : 'cursor-default'
                            }`
                      } ${isSelected ? 'ring-2 ring-indigo-600 dark:ring-indigo-400 ring-offset-1 dark:ring-offset-slate-900' : ''}`}
                    >
                      <div className="flex items-center justify-between gap-0.5">
                        <span
                          className={`text-[11px] sm:text-sm font-bold ${
                            isOccupied ? 'text-red-900 dark:text-red-100' : 'text-emerald-900 dark:text-emerald-100'
                          }`}
                        >
                          {code}
                        </span>
                        {isOccupied ? (
                          <Package className="w-3 h-3 sm:w-4 sm:h-4 text-red-600 dark:text-red-400 shrink-0" />
                        ) : (
                          <CheckCircle2 className="w-3 h-3 sm:w-4 sm:h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                        )}
                      </div>

                      <div className="min-w-0">
                        <span
                          className={`inline-block max-w-full truncate text-[9px] sm:text-xs font-semibold uppercase tracking-tight sm:tracking-wide px-1 sm:px-1.5 py-0.5 rounded leading-none ${
                            isOccupied
                              ? 'bg-red-200/80 dark:bg-red-900/70 text-red-900 dark:text-red-200'
                              : 'bg-emerald-200/80 dark:bg-emerald-900/70 text-emerald-900 dark:text-emerald-200'
                          }`}
                        >
                          <span className="sm:hidden">{isOccupied ? 'Occ' : 'Free'}</span>
                          <span className="hidden sm:inline">
                            {isOccupied ? 'Occupied' : 'Free'}
                          </span>
                        </span>
                        {isOccupied && loc.pallet && (
                          <p className="hidden sm:block text-xs font-medium text-red-900 dark:text-red-200 truncate mt-1">
                            {loc.pallet.pallet_number}
                          </p>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      )}
      {/* Occupied Pallet Details Modal */}
      {selectedLocation?.pallet && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/50 dark:bg-slate-950/75 flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pallet-modal-title"
        >
          <div className="bg-white dark:bg-slate-900 w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 p-6 space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="inline-block text-xs font-semibold uppercase tracking-wide px-2 py-0.5 rounded bg-red-100 dark:bg-red-950 text-red-800 dark:text-red-300 mb-1">
                  Location {selectedLocation.code} · Occupied
                </span>
                <h2 id="pallet-modal-title" className="text-lg font-bold text-slate-900 dark:text-slate-100">
                  Pallet {selectedLocation.pallet.pallet_number}
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close pallet details"
                onClick={() => setSelectedCode(null)}
                className="p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <dl className="grid grid-cols-2 gap-3 text-sm bg-slate-50 dark:bg-slate-800/60 rounded-xl p-4 border border-slate-200 dark:border-slate-700">
              <div className="col-span-2">
                <dt className="text-xs font-medium text-slate-500 dark:text-slate-400 uppercase">Item / Product</dt>
                <dd className="font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                  {selectedLocation.pallet.item_name}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-slate-500 dark:text-slate-400 uppercase">Barcode</dt>
                <dd className="font-mono text-slate-800 dark:text-slate-200 mt-0.5">
                  {selectedLocation.pallet.barcode}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-slate-500 dark:text-slate-400 uppercase">Quantity</dt>
                <dd className="font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                  {selectedLocation.pallet.quantity} units
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-slate-500 dark:text-slate-400 uppercase">Loaded By</dt>
                <dd className="text-slate-800 dark:text-slate-200 mt-0.5">
                  {selectedLocation.pallet.loaded_by_username || 'System'}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-slate-500 dark:text-slate-400 uppercase">Loaded At</dt>
                <dd className="text-slate-800 dark:text-slate-200 mt-0.5">
                  {new Date(selectedLocation.pallet.loaded_at).toLocaleString()}
                </dd>
              </div>
            </dl>

            <div className="flex items-center justify-end gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setSelectedCode(null)}
                className="px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer transition-colors"
              >
                Close
              </button>

              {canOperateStock && (
                <button
                  type="button"
                  data-testid="unload-pallet-btn"
                  disabled={unloadMutation.isPending}
                  onClick={() => unloadMutation.mutate(selectedLocation.code)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-red-600 rounded-lg hover:bg-red-700 dark:hover:bg-red-500 disabled:opacity-60 cursor-pointer transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                  {unloadMutation.isPending ? 'Unloading...' : 'Unload via A1'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Load Pallet Dialog */}
      {loadOpen && canOperateStock && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/50 dark:bg-slate-950/75 flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="load-modal-title"
        >
          <div className="bg-white dark:bg-slate-900 w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 id="load-modal-title" className="text-lg font-bold text-slate-900 dark:text-slate-100">
                  Load Pallet
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Palletizes at A1 and transfers via shuttle to the chosen bay.
                </p>
              </div>
              <button
                type="button"
                aria-label="Close load dialog"
                onClick={() => setLoadOpen(false)}
                className="p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {formError && (
              <div
                role="alert"
                data-testid="load-form-error"
                className="mb-4 flex items-start gap-2 rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/70 px-3 py-2 text-sm text-red-700 dark:text-red-300"
              >
                <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleLoadSubmit} className="space-y-3.5">
              <div>
                <label
                  htmlFor="pallet-number"
                  className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1"
                >
                  Pallet Number
                </label>
                <input
                  id="pallet-number"
                  required
                  placeholder="e.g. PLT-2001"
                  value={palletNumber}
                  onChange={(e) => setPalletNumber(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:focus:ring-indigo-400"
                />
              </div>

              <div>
                <label
                  htmlFor="barcode"
                  className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1"
                >
                  Barcode
                </label>
                <input
                  id="barcode"
                  required
                  placeholder="e.g. 8901000002001"
                  value={barcode}
                  onChange={(e) => setBarcode(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:focus:ring-indigo-400"
                />
              </div>

              <div>
                <label
                  htmlFor="item-name"
                  className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1"
                >
                  Item / Product Name
                </label>
                <input
                  id="item-name"
                  required
                  placeholder="e.g. Stepper Motor Assembly"
                  value={itemName}
                  onChange={(e) => setItemName(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:focus:ring-indigo-400"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="quantity"
                    className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Quantity
                  </label>
                  <input
                    id="quantity"
                    type="number"
                    min={1}
                    step={1}
                    required
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:focus:ring-indigo-400"
                  />
                </div>

                <div>
                  <label
                    htmlFor="destination"
                    className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Destination Bay
                  </label>
                  <select
                    id="destination"
                    required
                    value={destination}
                    onChange={(e) => setDestination(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:focus:ring-indigo-400"
                  >
                    {freeLocations.map((loc) => (
                      <option key={loc.code} value={loc.code}>
                        {loc.code} (Free)
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setLoadOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  data-testid="submit-load-btn"
                  disabled={loadMutation.isPending}
                  className="px-4 py-2 text-sm font-semibold text-white bg-indigo-600 dark:bg-indigo-500 rounded-lg hover:bg-indigo-700 dark:hover:bg-indigo-600 disabled:opacity-60 cursor-pointer transition-colors"
                >
                  {loadMutation.isPending ? 'Transferring...' : 'Confirm Load'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}