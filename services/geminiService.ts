import { auth } from '../firebaseConfig';
import { AiInsight } from '../types';

const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');

export type AiInsightResult = AiInsight & { source: 'gemini' | 'fallback' };

export const analyzePatientStatus = async (
  circleId: string,
  patientId: string
): Promise<AiInsightResult> => {
  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new Error('Not authenticated');
  }

  const token = await currentUser.getIdToken();
  const res = await fetch(`${API_BASE}/api/analyze`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ circleId, patientId }),
  });

  if (!res.ok) {
    let message = `Analysis request failed (${res.status})`;
    try {
      const errJson = (await res.json()) as { error?: { message?: string } };
      if (errJson?.error?.message) {
        message = errJson.error.message;
      }
    } catch {
      // ignore non-JSON body
    }
    throw new Error(message);
  }

  return (await res.json()) as AiInsightResult;
};
