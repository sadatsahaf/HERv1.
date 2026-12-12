import type { VercelRequest } from '@vercel/node';
import type { Firestore } from 'firebase-admin/firestore';
import { getAdminAuth, getAdminDb } from './firebaseAdmin.js';
import { HttpError } from './http.js';

export interface AuthenticatedUser {
  uid: string;
  email?: string;
}

export type VerifyIdTokenFn = (token: string) => Promise<{ uid: string; email?: string }>;

export async function requireUser(
  req: Pick<VercelRequest, 'headers'>,
  verifyToken?: VerifyIdTokenFn
): Promise<AuthenticatedUser> {
  const authHeader = req.headers.authorization;
  const headerValue = Array.isArray(authHeader) ? authHeader[0] : authHeader;

  if (!headerValue || !headerValue.toLowerCase().startsWith('bearer ')) {
    throw new HttpError(401, 'unauthorized', 'Missing or invalid Authorization header');
  }

  const token = headerValue.slice(7).trim();
  if (!token) {
    throw new HttpError(401, 'unauthorized', 'Missing bearer token');
  }

  const verifier: VerifyIdTokenFn =
    verifyToken ?? ((t: string) => getAdminAuth().verifyIdToken(t));

  try {
    const decoded = await verifier(token);
    if (!decoded.uid) {
      throw new HttpError(401, 'unauthorized', 'Invalid token');
    }
    return { uid: decoded.uid, email: decoded.email };
  } catch (err) {
    if (err instanceof HttpError) throw err;
    throw new HttpError(401, 'unauthorized', 'Invalid or expired token');
  }
}

export interface CircleDocReader {
  getCircleMemberUids: (circleId: string) => Promise<string[] | null>;
}

function defaultCircleReader(db: Firestore): CircleDocReader {
  return {
    getCircleMemberUids: async (circleId: string) => {
      const snap = await db.collection('circles').doc(circleId).get();
      if (!snap.exists) return null;
      const data = snap.data();
      return Array.isArray(data?.memberUids) ? (data.memberUids as string[]) : [];
    },
  };
}

export async function requireMember(
  uid: string,
  circleId: string,
  reader?: CircleDocReader
): Promise<void> {
  if (!circleId) {
    throw new HttpError(403, 'forbidden', 'Circle membership required');
  }

  const circleReader = reader ?? defaultCircleReader(getAdminDb());
  const members = await circleReader.getCircleMemberUids(circleId);

  if (!members || !members.includes(uid)) {
    throw new HttpError(403, 'forbidden', 'Not a member of this circle');
  }
}
