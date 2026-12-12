import { describe, expect, it } from 'vitest';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { z } from 'zod';
import { requireMember, requireUser } from '../lib/auth';
import { applyCors, HttpError, parseJsonBody, requireMethod } from '../lib/http';

function mockRes(): {
  res: VercelResponse;
  headers: Record<string, string>;
  statusCode: number | null;
  ended: boolean;
} {
  const state = {
    headers: {} as Record<string, string>,
    statusCode: null as number | null,
    ended: false,
  };
  const res = {
    setHeader(name: string, value: string) {
      state.headers[name.toLowerCase()] = value;
      return res;
    },
    status(code: number) {
      state.statusCode = code;
      return res;
    },
    end() {
      state.ended = true;
      return res;
    },
    json() {
      return res;
    },
  } as unknown as VercelResponse;

  return {
    res,
    get headers() {
      return state.headers;
    },
    get statusCode() {
      return state.statusCode;
    },
    get ended() {
      return state.ended;
    },
  };
}

describe('lib/auth', () => {
  it('returns 401 when Authorization header is missing or malformed', async () => {
    await expect(requireUser({ headers: {} })).rejects.toMatchObject({
      status: 401,
      code: 'unauthorized',
    });
    await expect(requireUser({ headers: { authorization: 'Basic abc' } })).rejects.toMatchObject({
      status: 401,
      code: 'unauthorized',
    });
    await expect(requireUser({ headers: { authorization: 'Bearer   ' } })).rejects.toMatchObject({
      status: 401,
      code: 'unauthorized',
    });
  });

  it('returns 401 when token verifier rejects', async () => {
    const failingVerifier = async () => {
      throw new Error('expired');
    };
    await expect(
      requireUser({ headers: { authorization: 'Bearer bad-token' } }, failingVerifier)
    ).rejects.toMatchObject({
      status: 401,
      code: 'unauthorized',
    });
  });

  it('returns uid and email when token verifier succeeds', async () => {
    const okVerifier = async (token: string) => {
      expect(token).toBe('good-token');
      return { uid: 'u1', email: 'u1@example.com' };
    };
    const user = await requireUser({ headers: { authorization: 'Bearer good-token' } }, okVerifier);
    expect(user).toEqual({ uid: 'u1', email: 'u1@example.com' });
  });

  it('denies non-member or missing circle with 403 and allows member', async () => {
    const reader = {
      getCircleMemberUids: async (cid: string) => (cid === 'c1' ? ['u1', 'u2'] : null),
    };

    await expect(requireMember('u3', 'c1', reader)).rejects.toMatchObject({
      status: 403,
      code: 'forbidden',
    });
    await expect(requireMember('u1', 'missing', reader)).rejects.toMatchObject({
      status: 403,
      code: 'forbidden',
    });
    await expect(requireMember('u1', 'c1', reader)).resolves.toBeUndefined();
  });
});

describe('lib/http', () => {
  it('allows only listed CORS origins and handles OPTIONS', () => {
    const allowed = 'http://localhost:5173, https://hercules.vercel.app';

    const m1 = mockRes();
    const ended1 = applyCors(
      { method: 'POST', headers: { origin: 'http://localhost:5173' } },
      m1.res,
      allowed
    );
    expect(ended1).toBe(false);
    expect(m1.headers['access-control-allow-origin']).toBe('http://localhost:5173');

    const m2 = mockRes();
    applyCors({ method: 'POST', headers: { origin: 'https://evil.com' } }, m2.res, allowed);
    expect(m2.headers['access-control-allow-origin']).toBeUndefined();

    const m3 = mockRes();
    const ended3 = applyCors(
      { method: 'OPTIONS', headers: { origin: 'https://hercules.vercel.app' } },
      m3.res,
      allowed
    );
    expect(ended3).toBe(true);
    expect(m3.statusCode).toBe(204);
  });

  it('enforces HTTP method, body size, and strict schema', () => {
    expect(() => requireMethod({ method: 'GET' }, 'POST')).toThrow(HttpError);

    const schema = z.object({ name: z.string() }).strict();
    expect(parseJsonBody({ body: { name: 'ok' }, headers: {} } as Pick<VercelRequest, 'body' | 'headers'>, schema)).toEqual({
      name: 'ok',
    });

    expect(() =>
      parseJsonBody({ body: { name: 'ok', extra: 1 }, headers: {} } as Pick<VercelRequest, 'body' | 'headers'>, schema)
    ).toThrow(HttpError);

    expect(() =>
      parseJsonBody({ body: { name: 'x'.repeat(3000) }, headers: {} } as Pick<VercelRequest, 'body' | 'headers'>, schema, 2048)
    ).toThrow(HttpError);
  });
});
