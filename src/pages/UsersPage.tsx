import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, KeyRound, RotateCcw, ShieldOff, UserPlus } from 'lucide-react';
import { FeedbackBanner } from '../components/FeedbackBanner';
import { Modal } from '../components/Modal';
import { useAuth } from '../context/auth-context';
import { api, ApiError } from '../lib/api';
import type { User, UserRole } from '../types/api';

const ROLES: UserRole[] = ['ADMIN', 'AUDITOR', 'TECHNICIAN'];

export function UsersPage() {
  const { user: currentUser } = useAuth();
  const queryClient = useQueryClient();

  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  const [createOpen, setCreateOpen] = useState(false);
  const [newUsername, setNewUsername] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newRole, setNewRole] = useState<UserRole>('TECHNICIAN');
  const [createError, setCreateError] = useState<string | null>(null);

  const [resetTarget, setResetTarget] = useState<User | null>(null);
  const [resetPassword, setResetPassword] = useState('');
  const [resetError, setResetError] = useState<string | null>(null);

  const usersQuery = useQuery({
    queryKey: ['users'],
    queryFn: api.listUsers,
  });

  const createMutation = useMutation({
    mutationFn: api.createUser,
    onSuccess: async (created) => {
      await queryClient.invalidateQueries({ queryKey: ['users'] });
      setCreateOpen(false);
      setNewUsername('');
      setNewPassword('');
      setNewRole('TECHNICIAN');
      setFeedback({
        type: 'success',
        text: `User '${created.username}' created with role ${created.role}.`,
      });
    },
    onError: (err) => {
      setCreateError(err instanceof ApiError ? err.message : 'Failed to create user.');
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: { role?: UserRole; is_active?: boolean } }) =>
      api.updateUser(id, payload),
    onSuccess: async (updated) => {
      await queryClient.invalidateQueries({ queryKey: ['users'] });
      setFeedback({
        type: 'success',
        text: `Updated '${updated.username}' (${updated.role}, ${
          updated.is_active ? 'Active' : 'Revoked'
        }).`,
      });
    },
    onError: (err) => {
      setFeedback({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'Failed to update user.',
      });
    },
  });

  const revokeMutation = useMutation({
    mutationFn: api.revokeUser,
    onSuccess: async (revoked) => {
      await queryClient.invalidateQueries({ queryKey: ['users'] });
      setFeedback({
        type: 'success',
        text: `Access revoked for '${revoked.username}'.`,
      });
    },
    onError: (err) => {
      setFeedback({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'Failed to revoke access.',
      });
    },
  });

  const resetMutation = useMutation({
    mutationFn: ({ id, password }: { id: number; password: string }) =>
      api.resetUserPassword(id, password),
    onSuccess: (res) => {
      setResetTarget(null);
      setResetPassword('');
      setFeedback({ type: 'success', text: res.detail });
    },
    onError: (err) => {
      setResetError(err instanceof ApiError ? err.message : 'Failed to reset password.');
    },
  });

  const handleCreateSubmit = (e: FormEvent) => {
    e.preventDefault();
    setCreateError(null);
    createMutation.mutate({
      username: newUsername.trim(),
      password: newPassword,
      role: newRole,
    });
  };

  const handleResetSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!resetTarget) return;
    setResetError(null);
    resetMutation.mutate({ id: resetTarget.id, password: resetPassword });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-zinc-950 dark:text-zinc-50 tracking-tight">
            User Management
          </h1>
          <p className="font-mono text-xs text-zinc-600 dark:text-zinc-400 mt-0.5">
            Operator accounts, role permissions, and access status
          </p>
        </div>

        <button
          type="button"
          data-testid="open-create-user-btn"
          onClick={() => {
            setCreateError(null);
            setCreateOpen(true);
          }}
          className="inline-flex items-center justify-center gap-1.5 self-start sm:self-auto min-h-[44px] sm:min-h-[38px] px-4 py-2 text-sm font-semibold text-white dark:text-zinc-950 bg-zinc-900 dark:bg-zinc-100 rounded-md hover:bg-zinc-800 dark:hover:bg-zinc-200 transition-colors"
        >
          <UserPlus className="w-4 h-4" aria-hidden="true" />
          Create User
        </button>
      </div>

      {feedback && (
        <FeedbackBanner
          type={feedback.type}
          text={feedback.text}
          testId="users-feedback"
          onDismiss={() => setFeedback(null)}
        />
      )}

      <div className="bg-white dark:bg-zinc-900 rounded-lg border border-zinc-300 dark:border-zinc-700 overflow-hidden">
        {usersQuery.isLoading ? (
          <div className="p-8 text-center font-mono text-sm text-zinc-600 dark:text-zinc-400">
            Loading operator directory...
          </div>
        ) : usersQuery.isError ? (
          <div
            role="alert"
            className="p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-sm text-red-900 dark:text-red-200 bg-red-50 dark:bg-red-950/70"
          >
            <span>Failed to load user directory. Check API connectivity and retry.</span>
            <button
              type="button"
              onClick={() => usersQuery.refetch()}
              className="self-start sm:self-auto min-h-[44px] sm:min-h-[36px] px-3 py-1.5 rounded-md border border-red-700 dark:border-red-400 font-semibold hover:bg-red-100 dark:hover:bg-red-900/60 transition-colors"
            >
              Retry
            </button>
          </div>
        ) : (usersQuery.data ?? []).length === 0 ? (
          <div className="p-8 text-center text-sm text-zinc-600 dark:text-zinc-400">
            No user accounts found. Create an operator account to grant floor access.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse">
              <thead className="bg-zinc-100 dark:bg-zinc-800/80 border-b border-zinc-300 dark:border-zinc-700 text-[11px] uppercase tracking-wider text-zinc-700 dark:text-zinc-300">
                <tr>
                  <th className="px-4 py-3 font-semibold">Username</th>
                  <th className="px-4 py-3 font-semibold">Role</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                {(usersQuery.data ?? []).map((u) => {
                  const isSelf = currentUser?.id === u.id;
                  return (
                    <tr
                      key={u.id}
                      data-testid={`user-row-${u.username}`}
                      className="hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-colors"
                    >
                      <td className="px-4 py-3 font-mono font-semibold text-zinc-950 dark:text-zinc-50 whitespace-nowrap">
                        {u.username}{' '}
                        {isSelf && (
                          <span className="ml-1.5 font-mono text-[11px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-950 text-amber-900 dark:text-amber-200 border border-amber-600/50">
                            You
                          </span>
                        )}
                      </td>

                      <td className="px-4 py-3">
                        <select
                          aria-label={`Role for ${u.username}`}
                          data-testid={`role-select-${u.username}`}
                          value={u.role}
                          disabled={isSelf || updateMutation.isPending}
                          onChange={(e) =>
                            updateMutation.mutate({
                              id: u.id,
                              payload: { role: e.target.value as UserRole },
                            })
                          }
                          className="min-h-[44px] sm:min-h-[34px] rounded-md border border-zinc-500 dark:border-zinc-500 bg-white dark:bg-zinc-950 px-2.5 py-1 font-mono text-xs font-semibold text-zinc-900 dark:text-zinc-100 disabled:bg-zinc-100 dark:disabled:bg-zinc-800/60 disabled:text-zinc-500 dark:disabled:text-zinc-400"
                        >
                          {ROLES.map((r) => (
                            <option key={r} value={r}>
                              {r}
                            </option>
                          ))}
                        </select>
                      </td>

                      <td className="px-4 py-3 whitespace-nowrap">
                        <span
                          className={`inline-block px-2 py-0.5 rounded font-mono text-xs font-bold border ${
                            u.is_active
                              ? 'bg-green-100 dark:bg-green-950 text-green-900 dark:text-green-200 border-green-700/60 dark:border-green-500/60'
                              : 'bg-zinc-200 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-300 border-zinc-500'
                          }`}
                        >
                          {u.is_active ? 'Active' : 'Revoked'}
                        </span>
                      </td>

                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            data-testid={`reset-password-btn-${u.username}`}
                            onClick={() => {
                              setResetError(null);
                              setResetPassword('');
                              setResetTarget(u);
                            }}
                            className="inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-[34px] px-2.5 py-1.5 text-xs font-medium text-zinc-900 dark:text-zinc-100 bg-white dark:bg-zinc-800 border border-zinc-500 dark:border-zinc-500 rounded-md hover:bg-zinc-100 dark:hover:bg-zinc-700 whitespace-nowrap transition-colors"
                          >
                            <KeyRound className="w-3.5 h-3.5" aria-hidden="true" />
                            Reset Password
                          </button>

                          {u.is_active ? (
                            <button
                              type="button"
                              data-testid={`revoke-user-btn-${u.username}`}
                              disabled={isSelf || revokeMutation.isPending}
                              onClick={() => revokeMutation.mutate(u.id)}
                              className="inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-[34px] px-2.5 py-1.5 text-xs font-semibold text-red-900 dark:text-red-200 bg-red-50 dark:bg-red-950/70 border border-red-600 dark:border-red-500 rounded-md hover:bg-red-100 dark:hover:bg-red-900/70 disabled:opacity-40 whitespace-nowrap transition-colors"
                            >
                              <ShieldOff className="w-3.5 h-3.5" aria-hidden="true" />
                              Revoke
                            </button>
                          ) : (
                            <button
                              type="button"
                              data-testid={`restore-user-btn-${u.username}`}
                              disabled={updateMutation.isPending}
                              onClick={() =>
                                updateMutation.mutate({
                                  id: u.id,
                                  payload: { is_active: true },
                                })
                              }
                              className="inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-[34px] px-2.5 py-1.5 text-xs font-semibold text-green-900 dark:text-green-200 bg-green-50 dark:bg-green-950/70 border border-green-700 dark:border-green-500 rounded-md hover:bg-green-100 dark:hover:bg-green-900/70 whitespace-nowrap transition-colors"
                            >
                              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                              Restore
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        titleId="create-user-title"
        title="Create User"
        closeLabel="Close create user dialog"
      >
        {createError && (
          <div
            role="alert"
            className="mb-4 flex items-start gap-2 rounded-md border border-red-600 dark:border-red-500 bg-red-50 dark:bg-red-950/70 px-3 py-2 text-sm text-red-900 dark:text-red-200"
          >
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0 text-red-700 dark:text-red-300" aria-hidden="true" />
            <span>{createError}</span>
          </div>
        )}

        <form data-testid="create-user-form" onSubmit={handleCreateSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="new-username"
              className="block text-xs font-semibold uppercase tracking-wider text-zinc-700 dark:text-zinc-300 mb-1"
            >
              Username
            </label>
            <input
              id="new-username"
              required
              value={newUsername}
              onChange={(e) => setNewUsername(e.target.value)}
              className="w-full min-h-[44px] sm:min-h-[38px] rounded-md border border-zinc-500 dark:border-zinc-500 bg-white dark:bg-zinc-950 px-3 py-2 text-sm font-mono text-zinc-950 dark:text-zinc-50"
            />
          </div>

          <div>
            <label
              htmlFor="new-password"
              className="block text-xs font-semibold uppercase tracking-wider text-zinc-700 dark:text-zinc-300 mb-1"
            >
              Initial Password
            </label>
            <input
              id="new-password"
              type="password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full min-h-[44px] sm:min-h-[38px] rounded-md border border-zinc-500 dark:border-zinc-500 bg-white dark:bg-zinc-950 px-3 py-2 text-sm text-zinc-950 dark:text-zinc-50"
            />
          </div>

          <div>
            <label
              htmlFor="new-role"
              className="block text-xs font-semibold uppercase tracking-wider text-zinc-700 dark:text-zinc-300 mb-1"
            >
              Role
            </label>
            <select
              id="new-role"
              value={newRole}
              onChange={(e) => setNewRole(e.target.value as UserRole)}
              className="w-full min-h-[44px] sm:min-h-[38px] rounded-md border border-zinc-500 dark:border-zinc-500 bg-white dark:bg-zinc-950 px-3 py-2 text-sm font-mono text-zinc-950 dark:text-zinc-50"
            >
              {ROLES.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="min-h-[44px] sm:min-h-[38px] px-4 py-2 text-sm font-medium text-zinc-900 dark:text-zinc-100 bg-white dark:bg-zinc-800 border border-zinc-500 dark:border-zinc-500 rounded-md hover:bg-zinc-100 dark:hover:bg-zinc-700 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              data-testid="submit-create-user-btn"
              disabled={createMutation.isPending}
              className="min-h-[44px] sm:min-h-[38px] px-4 py-2 text-sm font-semibold text-white dark:text-zinc-950 bg-zinc-900 dark:bg-zinc-100 rounded-md hover:bg-zinc-800 dark:hover:bg-zinc-200 disabled:opacity-60 transition-colors"
            >
              {createMutation.isPending ? 'Creating...' : 'Create User'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(resetTarget)}
        onClose={() => setResetTarget(null)}
        titleId="reset-password-title"
        title={resetTarget ? `Reset Password: ${resetTarget.username}` : ''}
        closeLabel="Close reset password dialog"
      >
        {resetError && (
          <div
            role="alert"
            className="mb-4 flex items-start gap-2 rounded-md border border-red-600 dark:border-red-500 bg-red-50 dark:bg-red-950/70 px-3 py-2 text-sm text-red-900 dark:text-red-200"
          >
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0 text-red-700 dark:text-red-300" aria-hidden="true" />
            <span>{resetError}</span>
          </div>
        )}

        <form onSubmit={handleResetSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="reset-password-input"
              className="block text-xs font-semibold uppercase tracking-wider text-zinc-700 dark:text-zinc-300 mb-1"
            >
              New Password
            </label>
            <input
              id="reset-password-input"
              type="password"
              required
              minLength={8}
              value={resetPassword}
              onChange={(e) => setResetPassword(e.target.value)}
              className="w-full min-h-[44px] sm:min-h-[38px] rounded-md border border-zinc-500 dark:border-zinc-500 bg-white dark:bg-zinc-950 px-3 py-2 text-sm text-zinc-950 dark:text-zinc-50"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setResetTarget(null)}
              className="min-h-[44px] sm:min-h-[38px] px-4 py-2 text-sm font-medium text-zinc-900 dark:text-zinc-100 bg-white dark:bg-zinc-800 border border-zinc-500 dark:border-zinc-500 rounded-md hover:bg-zinc-100 dark:hover:bg-zinc-700 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              data-testid="submit-reset-password-btn"
              disabled={resetMutation.isPending}
              className="min-h-[44px] sm:min-h-[38px] px-4 py-2 text-sm font-semibold text-white dark:text-zinc-950 bg-zinc-900 dark:bg-zinc-100 rounded-md hover:bg-zinc-800 dark:hover:bg-zinc-200 disabled:opacity-60 transition-colors"
            >
              {resetMutation.isPending ? 'Saving...' : 'Update Password'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
