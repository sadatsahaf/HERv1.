import type { VercelRequest, VercelResponse } from '@vercel/node';
import { applyCors, handleApiError, parseJsonBody, requireMethod, sendJson } from '../lib/http.js';
import { ingestBodySchema, processIngest } from '../lib/ingest.js';

function singleHeader(val: string | string[] | undefined): string | undefined {
  return Array.isArray(val) ? val[0] : val;
}

export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (applyCors(req, res)) return;

  try {
    requireMethod(req, 'POST');
    const body = parseJsonBody(req, ingestBodySchema, 4096);
    const deviceId = singleHeader(req.headers['x-device-id']);
    const deviceKey = singleHeader(req.headers['x-device-key']);
    const result = await processIngest(deviceId, deviceKey, body);
    sendJson(res, 200, result);
  } catch (err) {
    handleApiError(res, err);
  }
}
