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
} from 'lucide-react';
import { FeedbackBanner } from '../components/FeedbackBanner';
import { Modal } from '../components/Modal';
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

  const effectiveDestination = freeLocations.some((l) => l.code === destination)
    ? destination
    : (freeLocations[0]?.code ?? '');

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

  // fixed 409 conflict error when unloading a pallet that was already unloaded by another user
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
      void queryClient.invalidateQueries({ queryKey: ['warehouse-map'] });
    },
  });

  // fixed 409 conflict error when unloading a pallet that was already unloaded by another user
  const unloadMutation = useMutation({
    mutationFn: api.unloadPallet,
    onSuccess: async (res) => {
      await queryClient.invalidateQueries({ queryKey: ['warehouse-map'] });
      await queryClient.invalidateQueries({ queryKey: ['auditor-dashboard'] });
      await queryClient.invalidateQueries({ queryKey: ['shuttle-status'] });
      setSelectedCode(null);
      setFeedback({ type: 'success', text: res.detail });
    },
    onError: async (err) => {
      await queryClient.invalidateQueries({ queryKey: ['warehouse-map'] });
      await queryClient.invalidateQueries({ queryKey: ['auditor-dashboard'] });
      setSelectedCode(null);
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
    if (!effectiveDestination) {
      setFormError('Select a free destination bay.');
      return;
    }

    loadMutation.mutate({
      pallet_number: palletNumber.trim(),
      barcode: barcode.trim(),
      item_name: itemName.trim(),
      quantity: parsedQty,
      destination: effectiveDestination,
    });
  };

  const summary = mapQuery.data?.summary;

  return (
    <div className="space-y-4 sm:space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-zinc-950 dark:text-zinc-50 tracking-tight">
            Warehouse Floor Map
          </h1>
          <p className="font-mono text-xs text-zinc-600 dark:text-zinc-400 mt-0.5">
            24 Storage Bays · A1 Shuttle Transfer · 3s Sync
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => mapQuery.refetch()}
            className="inline-flex items-center justify-center gap-1.5 min-h-[44px] sm:min-h-[38px] px-3.5 py-2 text-sm font-medium text-zinc-900 dark:text-zinc-100 bg-white dark:bg-zinc-900 border border-zinc-500 dark:border-zinc-500 rounded-md hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
          >
            <RefreshCw className={`w-4 h-4 ${mapQuery.isFetching ? 'animate-spin' : ''}`} aria-hidden="true" />
            Refresh
          </button>

          {canOperateStock && (
            <button
              type="button"
              data-testid="open-load-dialog-btn"
              onClick={() => openLoadModal()}
              disabled={freeLocations.length === 0}
              className="inline-flex items-center justify-center gap-1.5 min-h-[44px] sm:min-h-[38px] px-4 py-2 text-sm font-semibold text-white dark:text-zinc-950 bg-zinc-900 dark:bg-zinc-100 rounded-md hover:bg-zinc-800 dark:hover:bg-zinc-200 disabled:opacity-50 transition-colors"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              Load Pallet
            </button>
          )}
        </div>
      </div>

      {feedback && (
        <FeedbackBanner
          type={feedback.type}
          text={feedback.text}
          testId="warehouse-feedback"
          onDismiss={() => setFeedback(null)}
        />
      )}

      <div className="bg-white dark:bg-zinc-900 rounded-lg border border-zinc-300 dark:border-zinc-700 px-3.5 py-3 sm:px-4 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs sm:text-sm" aria-label="Map legend">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center justify-center w-6 h-6 rounded bg-green-100 dark:bg-green-950/80 border border-green-700 dark:border-green-500 text-green-800 dark:text-green-300">
              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
            </span>
            <span className="font-medium text-zinc-800 dark:text-zinc-200">Free Bay</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center justify-center w-6 h-6 rounded bg-red-100 dark:bg-red-950/80 border border-red-600 dark:border-red-500 text-red-800 dark:text-red-300">
              <Package className="w-3.5 h-3.5" aria-hidden="true" />
            </span>
            <span className="font-medium text-zinc-800 dark:text-zinc-200">Occupied Bay</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center justify-center w-6 h-6 rounded bg-slate-200 dark:bg-slate-800 border-2 border-dashed border-slate-600 dark:border-slate-400 text-slate-800 dark:text-slate-200">
              <ArrowLeftRight className="w-3.5 h-3.5" aria-hidden="true" />
            </span>
            <span className="font-medium text-zinc-800 dark:text-zinc-200">Transfer (A1)</span>
          </div>
        </div>

        {summary && (
          <div className="flex flex-wrap items-center gap-3 sm:gap-4 text-xs sm:text-sm font-mono tabular-nums font-semibold pt-2 md:pt-0 border-t md:border-t-0 border-zinc-200 dark:border-zinc-800">
            <span
              className="px-2 py-1 rounded bg-red-50 dark:bg-red-950/60 border border-red-600/50 dark:border-red-500/60 text-red-900 dark:text-red-200"
              data-testid="map-occupied-count"
            >
              Occupied: {summary.occupied_count} / {summary.total_storage_slots}
            </span>
            <span
              className="px-2 py-1 rounded bg-green-50 dark:bg-green-950/60 border border-green-700/50 dark:border-green-500/60 text-green-900 dark:text-green-200"
              data-testid="map-free-count"
            >
              Free: {summary.free_count} / {summary.total_storage_slots}
            </span>
          </div>
        )}
      </div>

      {mapQuery.isLoading && (
        <div className="bg-white dark:bg-zinc-900 rounded-lg border border-zinc-300 dark:border-zinc-700 p-8 text-center font-mono text-sm text-zinc-600 dark:text-zinc-400">
          Loading bay matrix telemetry...
        </div>
      )}

      {mapQuery.isError && (
        <div
          role="alert"
          className="bg-red-50 dark:bg-red-950/70 border border-red-600 dark:border-red-500 rounded-lg p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-sm text-red-900 dark:text-red-200"
        >
          <span>Failed to fetch warehouse bay matrix. Check API connectivity and retry.</span>
          <button
            type="button"
            onClick={() => mapQuery.refetch()}
            className="self-start sm:self-auto min-h-[44px] sm:min-h-[36px] px-3 py-1.5 rounded-md border border-red-700 dark:border-red-400 font-semibold hover:bg-red-100 dark:hover:bg-red-900/60 transition-colors"
          >
            Retry
          </button>
        </div>
      )}

      {mapQuery.data && (
        <div className="bg-white dark:bg-zinc-900 rounded-lg border border-zinc-300 dark:border-zinc-700 p-2.5 sm:p-5">
          <div className="grid grid-cols-[18px_repeat(5,minmax(0,1fr))] sm:grid-cols-[32px_repeat(5,minmax(0,1fr))] gap-1.5 sm:gap-2.5">
            <div />
            {COLS.map((col) => (
              <div
                key={col}
                className="text-center font-mono text-xs sm:text-sm font-bold text-zinc-600 dark:text-zinc-400 pb-0.5 sm:pb-1"
              >
                {col}
              </div>
            ))}

            {ROWS.map((row) => (
              <div key={row} className="contents">
                <div className="flex items-center justify-center font-mono text-xs sm:text-sm font-bold text-zinc-600 dark:text-zinc-400">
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
                        className="overflow-hidden rounded-md border-2 border-dashed border-slate-600 dark:border-slate-400 bg-slate-100 dark:bg-slate-800/80 transfer-hatch p-1.5 sm:p-3 min-h-[64px] sm:min-h-[104px] flex flex-col justify-between"
                      >
                        <div className="flex items-center justify-between gap-0.5">
                          <span className="font-mono tabular-nums text-[11px] sm:text-sm font-bold text-slate-900 dark:text-slate-100">
                            {code}
                          </span>
                          <ArrowLeftRight
                            className="w-3 h-3 sm:w-4 sm:h-4 text-slate-700 dark:text-slate-300 shrink-0"
                            aria-hidden="true"
                          />
                        </div>
                        <div className="min-w-0">
                          <span className="inline-block max-w-full truncate font-mono text-[9px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-900 dark:text-slate-100 bg-slate-300/80 dark:bg-slate-700 px-1 sm:px-1.5 py-0.5 rounded leading-none">
                            <span className="sm:hidden">XFER</span>
                            <span className="hidden sm:inline">TRANSFER</span>
                          </span>
                          <p className="hidden sm:block text-[11px] font-medium text-slate-700 dark:text-slate-300 mt-1 leading-tight">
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
                      className={`overflow-hidden text-left rounded-md border-2 p-1.5 sm:p-3 min-h-[64px] sm:min-h-[104px] flex flex-col justify-between transition-colors ${
                        isOccupied
                          ? 'bg-red-50 dark:bg-red-950/50 border-red-600 dark:border-red-500 hover:bg-red-100 dark:hover:bg-red-950/80 active:bg-red-200/70'
                          : `bg-green-50 dark:bg-green-950/50 border-green-700 dark:border-green-500 ${
                              canOperateStock
                                ? 'hover:bg-green-100 dark:hover:bg-green-950/80 active:bg-green-200/70'
                                : 'cursor-default!'
                            }`
                      } ${
                        isSelected
                          ? 'ring-2 ring-amber-600 dark:ring-amber-400 ring-offset-2 ring-offset-white dark:ring-offset-zinc-900'
                          : ''
                      }`}
                    >
                      <div className="flex items-center justify-between gap-0.5 w-full">
                        <span
                          className={`font-mono tabular-nums text-[11px] sm:text-sm font-bold ${
                            isOccupied
                              ? 'text-red-950 dark:text-red-100'
                              : 'text-green-950 dark:text-green-100'
                          }`}
                        >
                          {code}
                        </span>
                        {isOccupied ? (
                          <Package
                            className="w-3 h-3 sm:w-4 sm:h-4 text-red-700 dark:text-red-300 shrink-0"
                            aria-hidden="true"
                          />
                        ) : (
                          <CheckCircle2
                            className="w-3 h-3 sm:w-4 sm:h-4 text-green-700 dark:text-green-300 shrink-0"
                            aria-hidden="true"
                          />
                        )}
                      </div>

                      <div className="min-w-0 w-full">
                        <span
                          className={`inline-block max-w-full truncate font-mono text-[9px] sm:text-[11px] font-bold uppercase tracking-wider px-1 sm:px-1.5 py-0.5 rounded leading-none ${
                            isOccupied
                              ? 'bg-red-200 dark:bg-red-900 text-red-950 dark:text-red-100'
                              : 'bg-green-200 dark:bg-green-900 text-green-950 dark:text-green-100'
                          }`}
                        >
                          <span className="sm:hidden">{isOccupied ? 'OCC' : 'FREE'}</span>
                          <span className="hidden sm:inline">{isOccupied ? 'OCCUPIED' : 'FREE'}</span>
                        </span>
                        {isOccupied && loc.pallet && (
                          <p className="hidden sm:block font-mono tabular-nums text-xs font-semibold text-red-950 dark:text-red-200 truncate mt-1">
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

      <Modal
        open={Boolean(selectedLocation?.pallet)}
        onClose={() => setSelectedCode(null)}
        titleId="pallet-modal-title"
        title={selectedLocation?.pallet ? `Pallet ${selectedLocation.pallet.pallet_number}` : ''}
        closeLabel="Close pallet details"
        badge={
          selectedLocation ? (
            <span className="inline-block font-mono text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-red-100 dark:bg-red-950 text-red-900 dark:text-red-200 border border-red-600/40 dark:border-red-500/50">
              Bay {selectedLocation.code} · OCCUPIED
            </span>
          ) : null
        }
      >
        {selectedLocation?.pallet && (
          <div className="space-y-5">
            <dl className="grid grid-cols-2 gap-3 text-sm bg-zinc-50 dark:bg-zinc-950 rounded-md p-4 border border-zinc-300 dark:border-zinc-700">
              <div className="col-span-2">
                <dt className="text-[11px] font-semibold tracking-wider text-zinc-600 dark:text-zinc-400 uppercase">
                  Item / Product
                </dt>
                <dd className="font-semibold text-zinc-950 dark:text-zinc-50 mt-0.5">
                  {selectedLocation.pallet.item_name}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] font-semibold tracking-wider text-zinc-600 dark:text-zinc-400 uppercase">
                  Barcode
                </dt>
                <dd className="font-mono tabular-nums text-zinc-900 dark:text-zinc-100 mt-0.5 break-all">
                  {selectedLocation.pallet.barcode}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] font-semibold tracking-wider text-zinc-600 dark:text-zinc-400 uppercase">
                  Quantity
                </dt>
                <dd className="font-mono tabular-nums font-semibold text-zinc-950 dark:text-zinc-50 mt-0.5">
                  {selectedLocation.pallet.quantity} units
                </dd>
              </div>
              <div>
                <dt className="text-[11px] font-semibold tracking-wider text-zinc-600 dark:text-zinc-400 uppercase">
                  Loaded By
                </dt>
                <dd className="font-mono text-zinc-900 dark:text-zinc-100 mt-0.5">
                  {selectedLocation.pallet.loaded_by_username || 'System'}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] font-semibold tracking-wider text-zinc-600 dark:text-zinc-400 uppercase">
                  Loaded At
                </dt>
                <dd className="font-mono tabular-nums text-xs text-zinc-900 dark:text-zinc-100 mt-0.5">
                  {new Date(selectedLocation.pallet.loaded_at).toLocaleString()}
                </dd>
              </div>
            </dl>

            <div className="flex items-center justify-end gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setSelectedCode(null)}
                className="min-h-[44px] sm:min-h-[38px] px-4 py-2 text-sm font-medium text-zinc-900 dark:text-zinc-100 bg-white dark:bg-zinc-800 border border-zinc-500 dark:border-zinc-500 rounded-md hover:bg-zinc-100 dark:hover:bg-zinc-700 transition-colors"
              >
                Close
              </button>

              {canOperateStock && (
                <button
                  type="button"
                  data-testid="unload-pallet-btn"
                  disabled={unloadMutation.isPending}
                  onClick={() => unloadMutation.mutate(selectedLocation.code)}
                  className="inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-[38px] px-4 py-2 text-sm font-semibold text-white bg-red-700 rounded-md hover:bg-red-800 dark:bg-red-600 dark:hover:bg-red-700 disabled:opacity-60 transition-colors"
                >
                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                  {unloadMutation.isPending ? 'Unloading...' : 'Unload via A1'}
                </button>
              )}
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={loadOpen && canOperateStock}
        onClose={() => setLoadOpen(false)}
        titleId="load-modal-title"
        title="Load Pallet"
        subtitle="Assigns pallet at transfer bay A1 for shuttle storage."
        closeLabel="Close load dialog"
      >
        {formError && (
          <div
            role="alert"
            data-testid="load-form-error"
            className="mb-4 flex items-start gap-2 rounded-md border border-red-600 dark:border-red-500 bg-red-50 dark:bg-red-950/70 px-3 py-2 text-sm text-red-900 dark:text-red-200"
          >
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0 text-red-700 dark:text-red-300" aria-hidden="true" />
            <span>{formError}</span>
          </div>
        )}

        <form onSubmit={handleLoadSubmit} className="space-y-3.5">
          <div>
            <label
              htmlFor="pallet-number"
              className="block text-xs font-semibold uppercase tracking-wider text-zinc-700 dark:text-zinc-300 mb-1"
            >
              Pallet Number
            </label>
            <input
              id="pallet-number"
              required
              placeholder="PLT-2001"
              value={palletNumber}
              onChange={(e) => setPalletNumber(e.target.value)}
              className="w-full min-h-[44px] sm:min-h-[38px] rounded-md border border-zinc-500 dark:border-zinc-500 bg-white dark:bg-zinc-950 px-3 py-2 text-sm font-mono text-zinc-950 dark:text-zinc-50 placeholder-zinc-500 dark:placeholder-zinc-400"
            />
          </div>

          <div>
            <label
              htmlFor="barcode"
              className="block text-xs font-semibold uppercase tracking-wider text-zinc-700 dark:text-zinc-300 mb-1"
            >
              Barcode
            </label>
            <input
              id="barcode"
              required
              placeholder="8901000002001"
              value={barcode}
              onChange={(e) => setBarcode(e.target.value)}
              className="w-full min-h-[44px] sm:min-h-[38px] rounded-md border border-zinc-500 dark:border-zinc-500 bg-white dark:bg-zinc-950 px-3 py-2 text-sm font-mono text-zinc-950 dark:text-zinc-50 placeholder-zinc-500 dark:placeholder-zinc-400"
            />
          </div>

          <div>
            <label
              htmlFor="item-name"
              className="block text-xs font-semibold uppercase tracking-wider text-zinc-700 dark:text-zinc-300 mb-1"
            >
              Item / Product Name
            </label>
            <input
              id="item-name"
              required
              placeholder="Stepper Motor Assembly"
              value={itemName}
              onChange={(e) => setItemName(e.target.value)}
              className="w-full min-h-[44px] sm:min-h-[38px] rounded-md border border-zinc-500 dark:border-zinc-500 bg-white dark:bg-zinc-950 px-3 py-2 text-sm text-zinc-950 dark:text-zinc-50 placeholder-zinc-500 dark:placeholder-zinc-400"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="quantity"
                className="block text-xs font-semibold uppercase tracking-wider text-zinc-700 dark:text-zinc-300 mb-1"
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
                className="w-full min-h-[44px] sm:min-h-[38px] rounded-md border border-zinc-500 dark:border-zinc-500 bg-white dark:bg-zinc-950 px-3 py-2 text-sm font-mono tabular-nums text-zinc-950 dark:text-zinc-50"
              />
            </div>

            <div>
              <label
                htmlFor="destination"
                className="block text-xs font-semibold uppercase tracking-wider text-zinc-700 dark:text-zinc-300 mb-1"
              >
                Destination Bay
              </label>
              <select
                id="destination"
                required
                value={effectiveDestination}
                onChange={(e) => setDestination(e.target.value)}
                className="w-full min-h-[44px] sm:min-h-[38px] rounded-md border border-zinc-500 dark:border-zinc-500 bg-white dark:bg-zinc-950 px-3 py-2 text-sm font-mono text-zinc-950 dark:text-zinc-50"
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
              className="min-h-[44px] sm:min-h-[38px] px-4 py-2 text-sm font-medium text-zinc-900 dark:text-zinc-100 bg-white dark:bg-zinc-800 border border-zinc-500 dark:border-zinc-500 rounded-md hover:bg-zinc-100 dark:hover:bg-zinc-700 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              data-testid="submit-load-btn"
              disabled={loadMutation.isPending}
              className="min-h-[44px] sm:min-h-[38px] px-4 py-2 text-sm font-semibold text-white dark:text-zinc-950 bg-zinc-900 dark:bg-zinc-100 rounded-md hover:bg-zinc-800 dark:hover:bg-zinc-200 disabled:opacity-60 transition-colors"
            >
              {loadMutation.isPending ? 'Transferring...' : 'Confirm Load'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}