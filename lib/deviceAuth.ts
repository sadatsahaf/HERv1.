import { createHmac, timingSafeEqual } from 'node:crypto';

export function deriveDeviceKey(
  deviceId: string,
  keyVersion: number,
  secret: string
): string {
  return createHmac('sha256', secret)
    .update(`${deviceId}:${keyVersion}`)
    .digest('hex');
}

export function verifyDeviceKey(providedKey: string, expectedKey: string): boolean {
  const providedBuf = Buffer.from(providedKey, 'utf8');
  const expectedBuf = Buffer.from(expectedKey, 'utf8');
  if (providedBuf.length !== expectedBuf.length) {
    return false;
  }
  return timingSafeEqual(providedBuf, expectedBuf);
}
