import type {
  AuditorDashboardResponse,
  LoadPalletPayload,
  LoginResponse,
  Pallet,
  ShuttleStatus,
  User,
  UserRole,
  WarehouseMapResponse,
} from '../types/api';

export const API_BASE_URL = __API_BASE_URL__;

const ACCESS_KEY = 'wms_access_token';
const REFRESH_KEY = 'wms_refresh_token';

export class ApiError extends Error {
  status: number;
  data: unknown;

  constructor(message: string, status: number, data?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
  }
}

export const tokenStorage = {
  getAccess: () => localStorage.getItem(ACCESS_KEY),
  getRefresh: () => localStorage.getItem(REFRESH_KEY),
  setTokens: (access: string, refresh: string) => {
    localStorage.setItem(ACCESS_KEY, access);
    localStorage.setItem(REFRESH_KEY, refresh);
  },
  setAccess: (access: string) => {
    localStorage.setItem(ACCESS_KEY, access);
  },
  clear: () => {
    localStorage.removeItem(ACCESS_KEY);
    localStorage.removeItem(REFRESH_KEY);
  },
};

function extractErrorMessage(data: unknown, fallback: string): string {
  if (!data || typeof data !== 'object') return fallback;
  const record = data as Record<string, unknown>;
  if (typeof record.detail === 'string') return record.detail;
  const messages: string[] = [];
  for (const [field, val] of Object.entries(record)) {
    if (Array.isArray(val)) {
      const text = val.map(String).join(', ');
      messages.push(field === 'non_field_errors' ? text : `${field}: ${text}`);
    } else if (typeof val === 'string') {
      messages.push(`${field}: ${val}`);
    }
  }
  return messages.length > 0 ? messages.join(' | ') : fallback;
}

async function tryRefreshAccessToken(): Promise<string | null> {
  const refresh = tokenStorage.getRefresh();
  if (!refresh) return null;

  const res = await fetch(`${API_BASE_URL}/api/auth/refresh/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refresh }),
  });

  if (!res.ok) {
    tokenStorage.clear();
    return null;
  }

  const data = (await res.json()) as { access?: string };
  if (!data.access) {
    tokenStorage.clear();
    return null;
  }

  tokenStorage.setAccess(data.access);
  return data.access;
}

async function request<T>(
  path: string,
  options: RequestInit = {},
  auth = true,
  allowRetry = true
): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (auth) {
    const token = tokenStorage.getAccess();
    if (token) headers.set('Authorization', `Bearer ${token}`);
  }

  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  if (res.status === 401 && auth && allowRetry) {
    const newAccess = await tryRefreshAccessToken();
    if (newAccess) {
      return request<T>(path, options, auth, false);
    }
  }

  const text = await res.text();
  let parsed: unknown = null;
  if (text) {
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = text;
    }
  }

  if (!res.ok) {
    const fallback = `Request failed (${res.status})`;
    throw new ApiError(extractErrorMessage(parsed, fallback), res.status, parsed);
  }

  return parsed as T;
}

export const api = {
  login: (username: string, password: string) =>
    request<LoginResponse>(
      '/api/auth/login/',
      { method: 'POST', body: JSON.stringify({ username, password }) },
      false
    ),

  me: () => request<User>('/api/auth/me/'),

  getWarehouseMap: () => request<WarehouseMapResponse>('/api/warehouse/map/'),

  loadPallet: (payload: LoadPalletPayload) =>
    request<{ detail: string; pallet: Pallet }>('/api/warehouse/load/', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  unloadPallet: (location: string) =>
    request<{ detail: string; pallet_number: string; location: string }>(
      '/api/warehouse/unload/',
      {
        method: 'POST',
        body: JSON.stringify({ location }),
      }
    ),

  getShuttleStatus: () => request<ShuttleStatus>('/api/shuttle/'),

  getAuditorDashboard: () =>
    request<AuditorDashboardResponse>('/api/dashboard/auditor/'),

  listUsers: () => request<User[]>('/api/users/'),

  createUser: (payload: { username: string; password: string; role: UserRole }) =>
    request<User>('/api/users/', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateUser: (id: number, payload: { role?: UserRole; is_active?: boolean }) =>
    request<User>(`/api/users/${id}/`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  revokeUser: (id: number) =>
    request<User>(`/api/users/${id}/`, { method: 'DELETE' }),

  resetUserPassword: (id: number, password: string) =>
    request<{ detail: string }>(`/api/users/${id}/reset-password/`, {
      method: 'POST',
      body: JSON.stringify({ password }),
    }),
};