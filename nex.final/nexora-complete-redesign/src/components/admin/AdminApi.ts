import type {
  AdminAuthStatus,
  InquiryItem,
  PublicSiteData,
} from '../../types/site';

export interface AdminSitePayload extends PublicSiteData {
  inquiries: InquiryItem[];
}

async function apiRequest<T>(url: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers || {});
  headers.set('X-Requested-With', 'XMLHttpRequest');
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(url, {
    ...options,
    credentials: 'include',
    headers,
  });

  const contentType = res.headers.get('content-type') || '';
  const isJson = contentType.includes('application/json');
  const data = (isJson ? await res.json().catch(() => ({})) : {}) as T & {
    error?: string;
  };
  if (!res.ok) {
    const message =
      data.error ||
      (!isJson
        ? `Server returned HTTP ${res.status} (${url} did not return JSON). Ensure Cloudflare Pages Functions are deployed.`
        : `Request failed (${res.status})`);
    const err = new Error(message) as Error & {
      status?: number;
    };
    err.status = res.status;
    throw err;
  }
  if (!isJson) {
    throw new Error(
      `API endpoint ${url} returned non-JSON content. Ensure Cloudflare Pages Functions (/functions) are deployed.`
    );
  }
  return data;
}

export function fetchAuthStatus(): Promise<AdminAuthStatus> {
  return apiRequest<AdminAuthStatus>('/api/admin/auth-status');
}

export function setupOwnerPassword(payload: {
  username: string;
  password: string;
  confirmPassword: string;
}): Promise<{ authenticated: boolean }> {
  return apiRequest('/api/admin/setup', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function loginAdmin(payload: {
  username: string;
  password: string;
}): Promise<{ authenticated: boolean }> {
  return apiRequest('/api/admin/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function logoutAdmin(): Promise<{ authenticated: boolean }> {
  return apiRequest('/api/admin/logout', { method: 'POST' });
}

export function fetchAdminSiteData(): Promise<AdminSitePayload> {
  return apiRequest<AdminSitePayload>('/api/admin/site-data');
}

export function saveAdminSection<T>(section: 'home' | 'about' | 'contact' | 'settings', data: T): Promise<T> {
  return apiRequest<T>(`/api/admin/sections/${section}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export function adminPost<T>(url: string, body: unknown): Promise<T> {
  return apiRequest<T>(url, {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export function adminPut<T>(url: string, body: unknown): Promise<T> {
  return apiRequest<T>(url, {
    method: 'PUT',
    body: JSON.stringify(body),
  });
}

export function adminPatch<T>(url: string, body: unknown): Promise<T> {
  return apiRequest<T>(url, {
    method: 'PATCH',
    body: JSON.stringify(body),
  });
}

export function adminDelete<T>(url: string): Promise<T> {
  return apiRequest<T>(url, { method: 'DELETE' });
}

export async function uploadAdminImage(file: File): Promise<string> {
  const dataBase64 = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read selected image file.'));
    reader.readAsDataURL(file);
  });

  const res = await apiRequest<{ url: string }>('/api/admin/upload', {
    method: 'POST',
    body: JSON.stringify({
      filename: file.name,
      contentType: file.type,
      dataBase64,
    }),
  });
  return res.url;
}
