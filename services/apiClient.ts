import { auth } from '../firebaseConfig';

const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');

async function authedPost<T>(path: string, body?: unknown): Promise<T> {
  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new Error('Not authenticated');
  }

  const token = await currentUser.getIdToken();
  const res = await fetch(`${API_BASE}${path}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    if (res.status === 404) {
      message = 'API server unavailable. Run vercel dev instead of npm run dev.';
    }
    try {
      const errJson = await res.json();
      if (errJson?.error?.message) {
        message = errJson.error.message;
      }
    } catch {
      // ignore non-JSON error body
    }
    throw new Error(message);
  }

  return res.json() as Promise<T>;
}

export const apiClient = {
  bootstrap: (): Promise<{ circleId: string; created: boolean }> =>
    authedPost<{ circleId: string; created: boolean }>('/api/bootstrap'),

  resetDemoData: async (): Promise<void> => {
    await authedPost<{ circleId: string; reset: boolean }>('/api/reset');
  },
};
