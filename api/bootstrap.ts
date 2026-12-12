import type { VercelRequest, VercelResponse } from '@vercel/node';
import { applyCors, handleApiError, requireMethod, sendJson } from '../lib/http.js';
import { requireUser } from '../lib/auth.js';
import { bootstrapCircle } from '../lib/bootstrap.js';

export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (applyCors(req, res)) return;

  try {
    requireMethod(req, 'POST');
    const user = await requireUser(req);
    const result = await bootstrapCircle(user.uid);
    sendJson(res, 200, result);
  } catch (err) {
    handleApiError(res, err);
  }
}
