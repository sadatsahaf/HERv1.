import type { VercelRequest, VercelResponse } from '@vercel/node';
import { requireMember, requireUser } from '../lib/auth.js';
import {
  analyzeBodySchema,
  analyzePatient,
  enforceAnalyzeRateLimit,
  loadCirclePatient,
} from '../lib/analyze.js';
import { applyCors, handleApiError, parseJsonBody, requireMethod, sendJson } from '../lib/http.js';

export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (applyCors(req, res)) return;

  try {
    requireMethod(req, 'POST');
    const user = await requireUser(req);
    enforceAnalyzeRateLimit(user.uid);
    const body = parseJsonBody(req, analyzeBodySchema, 2048);
    await requireMember(user.uid, body.circleId);
    const patient = await loadCirclePatient(body.circleId, body.patientId);
    const result = await analyzePatient(patient);
    sendJson(res, 200, result);
  } catch (err) {
    handleApiError(res, err);
  }
}
