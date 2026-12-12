import type { VercelRequest, VercelResponse } from '@vercel/node';
import { z } from 'zod';

export type ApiErrorCode =
  | 'unauthorized'
  | 'forbidden'
  | 'not_found'
  | 'invalid_request'
  | 'rate_limited'
  | 'method_not_allowed'
  | 'internal';

export class HttpError extends Error {
  readonly status: number;
  readonly code: ApiErrorCode;

  constructor(status: number, code: ApiErrorCode, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export function parseAllowedOrigins(raw: string | undefined): string[] {
  if (!raw) return [];
  return raw
    .split(',')
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
}

/**
 * Applies CORS headers for allowlisted origins and handles OPTIONS preflight.
 * Returns true if the request was a preflight OPTIONS request and has been ended.
 */
export function applyCors(
  req: Pick<VercelRequest, 'method' | 'headers'>,
  res: VercelResponse,
  allowedOriginsRaw = process.env.ALLOWED_ORIGINS
): boolean {
  const originHeader = req.headers.origin;
  const origin = Array.isArray(originHeader) ? originHeader[0] : originHeader;
  const allowed = parseAllowedOrigins(allowedOriginsRaw);

  res.setHeader('Vary', 'Origin');
  if (origin && allowed.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader(
      'Access-Control-Allow-Headers',
      'Content-Type, Authorization, x-device-id, x-device-key'
    );
  }

  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return true;
  }

  return false;
}

export function requireMethod(req: Pick<VercelRequest, 'method'>, expected: string): void {
  if (req.method !== expected) {
    throw new HttpError(405, 'method_not_allowed', `Method ${req.method ?? 'UNKNOWN'} not allowed`);
  }
}

export function parseJsonBody<T>(
  req: Pick<VercelRequest, 'body' | 'headers'>,
  schema: z.ZodType<T>,
  maxBytes = 2048
): T {
  const contentLengthHeader = req.headers['content-length'];
  const contentLength = Array.isArray(contentLengthHeader)
    ? Number(contentLengthHeader[0])
    : Number(contentLengthHeader);

  if (Number.isFinite(contentLength) && contentLength > maxBytes) {
    throw new HttpError(400, 'invalid_request', 'Request body too large');
  }

  let rawBody: unknown = req.body;
  if (typeof rawBody === 'string') {
    if (Buffer.byteLength(rawBody, 'utf8') > maxBytes) {
      throw new HttpError(400, 'invalid_request', 'Request body too large');
    }
    if (rawBody.trim() === '') {
      rawBody = {};
    } else {
      try {
        rawBody = JSON.parse(rawBody);
      } catch {
        throw new HttpError(400, 'invalid_request', 'Invalid JSON body');
      }
    }
  } else if (rawBody === undefined || rawBody === null) {
    rawBody = {};
  } else {
    const serializedSize = Buffer.byteLength(JSON.stringify(rawBody), 'utf8');
    if (serializedSize > maxBytes) {
      throw new HttpError(400, 'invalid_request', 'Request body too large');
    }
  }

  const parsed = schema.safeParse(rawBody);
  if (!parsed.success) {
    throw new HttpError(400, 'invalid_request', 'Request validation failed');
  }

  return parsed.data;
}

export function sendJson(res: VercelResponse, status: number, payload: unknown): void {
  res.status(status).json(payload);
}

export function handleApiError(res: VercelResponse, err: unknown): void {
  if (err instanceof HttpError) {
    sendJson(res, err.status, {
      error: {
        code: err.code,
        message: err.message,
      },
    });
    return;
  }

  console.error('Unhandled API error');
  sendJson(res, 500, {
    error: {
      code: 'internal',
      message: 'Internal server error',
    },
  });
}
