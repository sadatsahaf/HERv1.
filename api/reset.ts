import type { VercelRequest, VercelResponse } from '@vercel/node';
import { applyCors, handleApiError, HttpError, requireMethod, sendJson } from '../lib/http.js';
import { requireUser } from '../lib/auth.js';
import { resetCircle } from '../lib/bootstrap.js';

export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (applyCors(req, res)) return;

  try {
    requireMethod(req, 'POST');
    const user = await requireUser(req);

    if (process.env.ALLOW_RESET !== 'true') {
      throw new HttpError(403, 'forbidden', 'Demo reset is disabled');
    }

    const result = await resetCircle(user.uid);
    sendJson(res, 200, result);
  } catch (err) {
    handleApiError(res, err);
  }
}
