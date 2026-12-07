const BASE = import.meta.env.VITE_API_BASE || '/api';
const SESSION_KEY = 'alumni-portal-session';

export class ApiError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details || {};
  }
}

// ---- session (kept in sessionStorage so a refresh keeps you signed in, closing the tab signs you out) ----
export const loadSession = () => {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};
export const saveSession = (session) => {
  try { sessionStorage.setItem(SESSION_KEY, JSON.stringify(session)); } catch { /* storage unavailable: stay signed in for this page only */ }
};
export const clearSession = () => {
  try { sessionStorage.removeItem(SESSION_KEY); } catch { /* ignore */ }
};

let onUnauthorized = () => {};
export const setUnauthorizedHandler = (fn) => { onUnauthorized = fn; };

async function request(method, path, body) {
  const session = loadSession();
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (session?.token) headers.Authorization = `Bearer ${session.token}`;

  let res;
  try {
    res = await fetch(BASE + path, { method, headers, body: body !== undefined ? JSON.stringify(body) : undefined });
  } catch {
    throw new ApiError(0, 'NETWORK', 'Cannot reach the server. Check your connection and try again.');
  }
  if (res.status === 204) return null;

  let data = null;
  try { data = await res.json(); } catch { /* non-JSON body */ }

  if (!res.ok) {
    if (res.status === 401 && session?.token && path !== '/auth/google') onUnauthorized();
    const err = data?.error;
    throw new ApiError(res.status, err?.code, err?.message || 'Something went wrong. Please try again.', err?.details);
  }
  return data;
}

export const api = {
  loginWithGoogle: (credential) => request('POST', '/auth/google', { credential }),
  me: () => request('GET', '/auth/me'),
  organisations: () => request('GET', '/organisations'),
  listAlumni: (params) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => { if (v !== '' && v != null) qs.set(k, String(v)); });
    return request('GET', `/admin/alumni?${qs}`);
  },
  // `base` is "/alumni/me" for an alumnus or "/admin/alumni/:id" for an admin
  getProfile: (base) => request('GET', base),
  updateContact: (base, contactNumber) => request('PUT', `${base}/contact`, { contactNumber }),
  addEducation: (base, data) => request('POST', `${base}/education`, data),
  updateEducation: (base, id, data) => request('PUT', `${base}/education/${id}`, data),
  deleteEducation: (base, id) => request('DELETE', `${base}/education/${id}`),
  addOrganisation: (base, data) => request('POST', `${base}/organisations`, data),
  updateOrganisation: (base, id, data) => request('PUT', `${base}/organisations/${id}`, data),
  deleteOrganisation: (base, id) => request('DELETE', `${base}/organisations/${id}`),
};
